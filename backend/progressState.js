// State global untuk tracking progress pengiriman WhatsApp
let state = {
  total: 0,
  terkirim: 0,
  gagal: 0,
  batchSekarang: 0,
  totalBatch: 0,
  status: "idle", // idle | mengirim | menunggu_batch | selesai
};

function getState() {
  const progress =
    state.total > 0 ? Math.round((state.terkirim / state.total) * 100) : 0;

  return {
    ...state,
    progress,
  };
}

function resetState(total, totalBatch) {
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

module.exports = { getState, resetState, updateState };
