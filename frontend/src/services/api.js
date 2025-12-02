import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add to userAPI object
export const userAPI = {
  register: async (userData) => {
    const response = await api.post("/users/register", userData);
    return response.data;
  },

  import: async (seed, name, email, role) => {
    const response = await api.post("/users/import", {
      seed,
      name,
      email,
      role,
    });
    return response.data;
  },

  getProfile: async (address) => {
    const response = await api.get(`/users/${address}`);
    return response.data;
  },

  getStats: async (address) => {
    const response = await api.get(`/users/${address}/stats`);
    return response.data;
  },

  getTestFunds: async (address, amount = 1000) => {
    const response = await api.post(`/users/${address}/fund-test`, { amount });
    return response.data;
  },

  // NEW: Setup trust lines
  setupTrustLines: async (address, seed) => {
    const response = await api.post(`/users/${address}/setup-trustlines`, {
      seed,
    });
    return response.data;
  },

  fundWallet: async (address, seed) => {
    const response = await api.post(`/users/${address}/fund`, { seed });
    return response.data;
  },
};

export const loanAPI = {
  create: async (loanData) => {
    const response = await api.post("/loans/create", loanData);
    return response.data;
  },

  getOpen: async (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const response = await api.get(`/loans/open?${params}`);
    return response.data;
  },

  getById: async (loanId) => {
    const response = await api.get(`/loans/${loanId}`);
    return response.data;
  },

  fund: async (loanId, lenderData) => {
    const response = await api.post(`/loans/${loanId}/fund`, lenderData);
    return response.data;
  },

  completeMilestone: async (loanId, milestoneIndex, borrowerSeed) => {
    const response = await api.post(
      `/loans/${loanId}/milestone/${milestoneIndex}/complete`,
      {
        borrowerSeed,
      }
    );
    return response.data;
  },

  getUserLoans: async (address, role) => {
    console.log(`🔍 Fetching loans for ${address} as ${role}`);
    const response = await api.get(`/loans/user/${address}?role=${role}`);
    console.log(`📦 Received:`, response.data);
    return response.data;
  },
};

export default api;
