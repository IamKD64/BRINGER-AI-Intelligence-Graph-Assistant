// frontend/src/services/api.js
const API_BASE = "http://localhost:5000"; // Ensure this matches your backend port

export const api = {
  // Sync the repo data to the graph
  async uploadRepo(filesData) {
    const response = await fetch(`${API_BASE}/chat/upload-repo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: filesData }),
    });
    if (!response.ok) throw new Error("Repository synchronization failed.");
    return response.json();
  },

  // Send queries to the cognitive agent
  async sendMessage(query, context) {
    const response = await fetch(`${API_BASE}/chat/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: query, persona: "jarvis", nodesContext: context }),
    });
    return response.json();
  }
};