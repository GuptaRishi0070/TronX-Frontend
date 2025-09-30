require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

/* -------------------- AUTH WIRING (use your own) -------------------- */
/* If you already have auth, remove this and use your real middleware.
   All routes below expect req.user to exist with { id: <mongo id> } */
function authRequired(req, res, next) {
  // Example: you already decoded JWT and set req.user = { id: '...' }
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

/* -------------------- DB & MODELS -------------------- */
const TIER_DEFS = {
  1: { name: 'Pool1',  entry: 2,     nextUpgrade: 20,    withdraw: 8,      totalDonation: 28 },
  2: { name: 'Pool2',  entry: 20,    nextUpgrade: 80,    withdraw: 200,    totalDonation: 280 },
  3: { name: 'Pool3',  entry: 80,    nextUpgrade: 120,   withdraw: 1000,   totalDonation: 1120 },
  4: { name: 'Pool4',  entry: 120,   nextUpgrade: 680,   withdraw: 1000,   totalDonation: 1680 },
  5: { name: 'Pool5',  entry: 680,   nextUpgrade: 1520,  withdraw: 8000,   totalDonation: 9520 },
  6: { name: 'Pool6',  entry: 1520,  nextUpgrade: 6280,  withdraw: 15000,  totalDonation: 21280 },
  7: { name: 'Pool7',  entry: 6280,  nextUpgrade: 17920, withdraw: 70000,  totalDonation: 87920 },
  8: { name: 'Pool8',  entry: 17920, nextUpgrade: 25880, withdraw: 225000, totalDonation: 250880 },
  9: { name: 'Pool9',  entry: 25880, nextUpgrade: 62320, withdraw: 300000, totalDonation: 362320 },
 10: { name: 'Pool10', entry: 62320, nextUpgrade: 0,     withdraw: 872480, totalDonation: 872480 },
};

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
}, { timestamps: true });

const SlotMixed = mongoose.Schema.Types.Mixed;

const PoolInstanceSchema = new mongoose.Schema({
  tier: { type: Number, required: true, index: true },
  tierMeta: {
    name: String, entry: Number, nextUpgrade: Number,
    withdraw: Number, totalDonation: Number
  },
  // slots[0] = leader; slots[1..14] = members
  slots: { type: [SlotMixed], default: Array(15).fill(null) },
  open: { type: Boolean, default: true, index: true },
}, { timestamps: true });

PoolInstanceSchema.methods.firstEmptyMemberIndex = function () {
  for (let i = 1; i <= 14; i++) if (!this.slots[i]) return i;
  return -1;
};

const User = mongoose.model('User', UserSchema);
const PoolInstance = mongoose.model('PoolInstance', PoolInstanceSchema);

/* -------------------- DB CONNECT -------------------- */
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pools');

/* -------------------- HELPERS -------------------- */
function ensureTier(tier) {
  if (!TIER_DEFS[tier]) throw new Error('Invalid tier');
  return TIER_DEFS[tier];
}

async function oldestOpenMatrix(tier, session) {
  return PoolInstance.findOne({ tier, open: true }).sort({ createdAt: 1 }).session(session);
}

async function createMatrixWithLeader(tier, leaderId, session) {
  const meta = ensureTier(tier);
  const slots = Array(15).fill(null);
  slots[0] = { user: leaderId, joinedAt: new Date() };
  const [doc] = await PoolInstance.create([{ tier, tierMeta: meta, slots, open: true }], { session });
  return doc;
}

function indexToLevel(i) {
  // heap depth: 0=leader, 1=L1 (2 slots), 2=L2 (4 slots), 3=L3 (8 slots)
  if (i === 0) return { level: 0, label: 'LEADER' };
  if (i >= 1 && i <= 2) return { level: 1, label: 'L1' };
  if (i >= 3 && i <= 6) return { level: 2, label: 'L2' };
  if (i >= 7 && i <= 14) return { level: 3, label: 'L3' };
  return { level: null, label: 'UNKNOWN' };
}

function childIndexesOf(i) {
  // binary heap children
  const left = 2 * i + 1;
  const right = 2 * i + 2;
  return [left <= 14 ? left : null, right <= 14 ? right : null].filter(x => x !== null);
}

function subtreeIndexes(i) {
  // gather all indexes under i (children + grandchildren) within 0..14
  const q = [i];
  const out = [];
  while (q.length) {
    const n = q.shift();
    const [l, r] = childIndexesOf(n);
    [l, r].forEach(c => {
      if (c !== null) {
        out.push(c);
        q.push(c);
      }
    });
  }
  return out;
}

/* -------------------- ROUTES (AUTH REQUIRED) -------------------- */

/**
 * POST /pools/:tier/join
 * Body: {}  (uses req.user.id)
 */
app.post('/pools/:tier/join', authRequired, async (req, res) => {
  const tier = Number(req.params.tier);
  const userId = req.user.id;
  const now = new Date();

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    ensureTier(tier);
    // Ensure the user exists (optional if you manage users elsewhere)
    const exists = await User.findById(userId).session(session);
    if (!exists) throw new Error('User not found');

    let matrix = await oldestOpenMatrix(tier, session);

    if (!matrix) {
      // user becomes leader of a NEW matrix
      matrix = await createMatrixWithLeader(tier, userId, session);
      await session.commitTransaction();
      session.endSession();
      return res.status(201).json({
        role: 'LEADER',
        tier,
        instanceId: matrix._id,
        slotIndex: 0,
        matrix
      });
    }

    // If leader empty (shouldn’t happen), assign as leader
    if (!matrix.slots[0]) {
      const updated = await PoolInstance.findOneAndUpdate(
        { _id: matrix._id, 'slots.0': null, open: true },
        { $set: { 'slots.0': { user: userId, joinedAt: now } } },
        { new: true, session }
      );
      await session.commitTransaction();
      session.endSession();
      return res.json({ role: 'LEADER', tier, instanceId: updated._id, slotIndex: 0, matrix: updated });
    }

    const idx = matrix.firstEmptyMemberIndex();
    if (idx === -1) {
      // just got full — close and retry once
      matrix.open = false;
      await matrix.save({ session });
      await session.commitTransaction();
      session.endSession();
      return app._router.handle(req, res);
    }

    // Guarded placement (FIFO by DB write)
    const placed = await PoolInstance.findOneAndUpdate(
      { _id: matrix._id, [`slots.${idx}`]: null, open: true },
      { $set: { [`slots.${idx}`]: { user: userId, joinedAt: now } } },
      { new: true, session }
    );

    if (!placed) {
      await session.abortTransaction();
      session.endSession();
      // retry once
      return app._router.handle(req, res);
    }

    // close if full
    const full = placed.slots.every(Boolean);
    if (full && placed.open) {
      placed.open = false;
      await placed.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    const lvl = indexToLevel(idx);
    res.json({
      role: 'MEMBER',
      tier,
      instanceId: placed._id,
      slotIndex: idx,
      level: lvl.label,
      matrix: placed,
      closed: full
    });
  } catch (e) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ error: e.message });
  }
});

/**
 * GET /me/pools
 * Returns all matrices the authed user is in, with level and team counts.
 */
app.get('/me/pools', authRequired, async (req, res) => {
  try {
    const userId = req.user.id;

    const matrices = await PoolInstance.find({ 'slots.user': new mongoose.Types.ObjectId(userId) })
      .sort({ tier: 1, createdAt: 1 });

    const result = matrices.map(m => {
      const idx = m.slots.findIndex(s => s && String(s.user) === String(userId));
      const role = idx === 0 ? 'LEADER' : 'MEMBER';
      const { label } = indexToLevel(idx);

      // Team counts under THIS user
      const underIdx = subtreeIndexes(idx);
      const teamFilled = underIdx.filter(i => m.slots[i]).length;
      const teamTotal = underIdx.length;

      // If the user is the leader, also show per-leg counts:
      let legs = undefined;
      if (idx === 0) {
        const L1 = [1, 2];
        const L2 = [3, 4, 5, 6];
        const L3 = [7, 8, 9, 10, 11, 12, 13, 14];
        legs = {
          L1: { filled: L1.filter(i => m.slots[i]).length, total: L1.length },
          L2: { filled: L2.filter(i => m.slots[i]).length, total: L2.length },
          L3: { filled: L3.filter(i => m.slots[i]).length, total: L3.length },
        };
      }

      return {
        instanceId: m._id,
        tier: m.tier,
        tierMeta: m.tierMeta,
        role,
        slotIndex: idx,
        level: label,             // LEADER / L1 / L2 / L3
        team: { filled: teamFilled, total: teamTotal }, // people under you
        legs,
        open: m.open,
        createdAt: m.createdAt,
        joinedAt: m.slots[idx]?.joinedAt || null
      };
    });

    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/**
 * GET /pools/:tier/open
 * For visibility / debugging
 */
app.get('/pools/:tier/open', authRequired, async (req, res) => {
  try {
    const tier = Number(req.params.tier);
    const m = await PoolInstance.findOne({ tier, open: true }).sort({ createdAt: 1 });
    res.json(m || null);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/* -------------------- SERVER -------------------- */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Pool service on :${PORT}`));

module.exports = app;
