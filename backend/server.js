// backend/server.js
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '15mb' }));

// Initialize official Google AI Client SDK via Environment Token
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_MEMORIES = {
  activeSessionUser: { id: "operator_01", name: "Operator Alpha", persona: "jarvis" },
  indexedFilesLog: []
};

// ========================================================
// UNIVERSAL DATA FORMAT ONTOLOGY INGESTOR
// ========================================================
app.post('/chat/upload-repo', (req, res) => {
  const { files } = req.body; 
  if (!files || !Array.isArray(files) || files.length === 0) {
    return res.status(400).json({ error: "Empty or invalid stream payload vectors received." });
  }

  const responseNodes = [
    { id: "Operator Desk", group: "Operator", val: 8, summary: "Active Terminal Human Operator Desk Node Control Console." },
    { id: "B.R.I.N.G.E.R Core", group: "Core Agent", val: 12, summary: "Central Cognitive Routing Layer Engine Framework." }
  ];
  const responseLinks = [
    { source: "Operator Desk", target: "B.R.I.N.G.E.R Core", type: "COMMUNICATES_WITH" }
  ];

  files.forEach((file) => {
    if (!file || !file.filename) return;
    
    const path = file.filename;
    const ext = file.extension || "unknown";
    let entityClass = "System Asset"; 
    let customWeight = 30; 

    // Categorize absolutely every incoming format; classify code files and notebooks explicitly
    if (['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'cpp', 'html', 'ipynb'].includes(ext)) {
      entityClass = "System Component";
      customWeight = file.lines || 60;
    } else if (['json', 'csv', 'yaml', 'yml', 'xml', 'md'].includes(ext)) {
      entityClass = "Heavy Component";
      customWeight = file.lines || 80;
    }

    responseNodes.push({
      id: path,
      group: entityClass,
      val: Math.max(5, customWeight / 14),
      summary: `Ontology Element: ${path}\nFormat Extension Type: [${ext.toUpperCase()}]\nEntity Node Class: ${entityClass}\nRelational Status: Synchronized.`
    });

    responseLinks.push({ 
      source: "B.R.I.N.G.E.R Core", 
      target: path, 
      type: entityClass === "Heavy Component" ? "SUPERVISES_ASSET" : "DEPENDS_ON" 
    });
  });

  if (responseNodes.length > 3) {
    for (let i = 2; i < responseNodes.length - 1; i++) {
      responseLinks.push({
        source: responseNodes[i].id,
        target: responseNodes[i + 1].id,
        type: "IMPORTS_MODULE"
      });
    }
  }

  SYSTEM_MEMORIES.indexedFilesLog = responseNodes;
  res.json({ nodes: responseNodes, links: responseLinks });
});

// ========================================================
// LIVE GOOGLE GEMINI AI INFERENCE ROUTE
// ========================================================
app.post('/chat/send', async (req, res) => {
  const { message, nodesContext } = req.body;

  try {
    const fileStructureContext = nodesContext 
      ? nodesContext.map(node => `- ${node.id} (${node.group})`).join("\n")
      : "No files uploaded yet.";

    const systemPrompt = `You are B.R.I.N.G.E.R, a high-intelligence desktop engineering console AI. 
Analyze requests technically, cleanly, and directly without fluff or formatting explanations.
Do not use emojis under any circumstances.

Current Desktop Knowledge Graph Structure:
${fileStructureContext}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', text: `${systemPrompt}\n\nOperator Query: ${message}` }
      ]
    });

    res.json({
      answer: response.text || "Communication loop completed with blank token responses."
    });

  } catch (error) {
    console.error("Gemini API Pipeline Failure:", error);
    res.status(500).json({ 
      answer: "API INFERENCE FAULT: Verify that your GEMINI_API_KEY is active and valid inside your server config environment files." 
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`[B.R.I.N.G.E.R COGNITIVE ENGINE INITIALIZED] Online on port ${PORT}`);
  console.log(`================================================================`);
});