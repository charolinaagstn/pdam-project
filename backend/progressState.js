// State global untuk tracking progress pengiriman WhatsApp
let state = {
  total: 0,
  terkirim: 0,
  gagal: 0,
  batchSekarang: 0,
  totalBatch: 0,
  status: "idle", // idle | mengirim | menunggu_batch | selesai | dihentikan
};

let stopRequested = false;

function getState() {
  // Progress dihitung dari total yang sudah diproses (berhasil + gagal)
  const progress =
    state.total > 0
      ? Math.round(((state.terkirim + state.gagal) / state.total) * 100)
      : 0;

  return {
    ...state,
    progress,
  };
}

function resetState(total, totalBatch) {
  stopRequested = false;
  state = {
    total,
    terkirim: 0,
    gagal: 0,
    batchSekarang: 0,
    totalBatch,
    status: "mengirim",
  };
}

function updateState(updates) {
  Object.assign(state, updates);
}

function requestStop() {
  stopRequested = true;
}

function isStopRequested() {
  return stopRequested;
}

module.exports = { getState, resetState, updateState, requestStop, isStopRequested };
