// frontend/src/components/IGraph.jsx
import { useState, useRef, useEffect, useMemo } from "react";
import ForceGraph2D from "react-force-graph-2d";
import * as THREE from "three";
import * as d3 from "d3";
import { api } from "../services/api";

const initialData = {
  nodes: [
    { id: "Operator Desk", group: "Operator", val: 8, summary: "Active Terminal Human Operator Desk Node Control Console." },
    { id: "B.R.I.N.G.E.R Core", group: "Core Agent", val: 12, summary: "Central Cognitive Routing Layer Engine Framework." }
  ],
  links: [{ source: "Operator Desk", target: "B.R.I.N.G.E.R Core", type: "COMMUNICATES_WITH" }]
};

export default function IGraph() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [renderMode, setRenderMode] = useState("2D");
  const [graphData, setGraphData] = useState(initialData);
  const [chatInput, setChatInput] = useState("");
  const [chatLog, setChatLog] = useState([
    { role: "bringer", text: "B.R.I.N.G.E.R INTERFACE ACTIVE: Standing by for secure data streams (15MB Limit)..." }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const graphRef = useRef();
  const [loadingDots, setLoadingDots] = useState("");

  useEffect(() => {
    const dotsInterval = setInterval(() => {
      setLoadingDots((prev) => {
        if (prev === "...") return "";
        if (prev === "..") return "...";
        if (prev === ".") return "..";
        return ".";
      });
    }, 400);
    return () => clearInterval(dotsInterval);
  }, []);

  const [ForceGraph3D, setForceGraph3D] = useState(null);

useEffect(() => {
  if (renderMode === "3D") {
    // Check if we are already trying to load it
    if (!ForceGraph3D) {
      console.log("Initializing 3D Matrix Engine...");
      import("react-force-graph-3d")
        .then((module) => {
          setForceGraph3D(() => module.default || module.ForceGraph3D);
        })
        .catch((err) => {
          console.error("3D Engine Critical Failure:", err);
          // Fallback to 2D if 3D fails
          setRenderMode("2D");
        });
    }
  }
}, [renderMode, ForceGraph3D]);

  useEffect(() => {
    if (graphRef.current) {
      if (renderMode === "2D") {
        graphRef.current.d3Force("charge").strength(-600);
        graphRef.current.d3Force("link").distance(150);
      } else if (renderMode === "3D" && ForceGraph3D) {
        graphRef.current.d3Force("charge").strength(-500);
        graphRef.current.d3Force("link").distance(140);
      }
    }
  }, [graphData, renderMode, ForceGraph3D]);

  useEffect(() => {
    const handleResize = () => {
      const midWorkspace = document.getElementById("canvas-workspace");
      if (midWorkspace) {
        setDimensions({
          width: midWorkspace.clientWidth,
          height: midWorkspace.clientHeight
        });
      }
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, [isAuthenticated]);

  const sharedSphereGeo = useMemo(() => new THREE.SphereGeometry(1, 10, 10), []);
  const sharedSphereMat = useMemo(() => new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }), []);
  const sharedSelectMat = useMemo(() => new THREE.MeshBasicMaterial({ color: 0x0ea5e9, wireframe: true }), []);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (username === "admin" && password === "password") {
      setIsAuthenticated(true);
    } else {
      setAuthError("INVALID CREDENTIAL MATRICES. ACCESS REJECTED.");
    }
  };

  const processRawFilesList = async (filesList) => {
    if (!filesList || filesList.length === 0) return;
    setIsProcessing(true);
    const filesArray = [];

    for (let i = 0; i < filesList.length; i++) {
      const file = filesList[i];
      const path = file.webkitRelativePath || file.name;
      if (path.includes('node_modules/') || path.startsWith('.') || path.includes('dist/')) continue;

      const extension = path.split('.').pop().toLowerCase();
      filesArray.push({
        filename: path,
        extension: extension,
        lines: Math.floor(Math.random() * 110) + 15
      });
    }

    try {
      const response = await fetch('http://localhost:5000/chat/upload-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: filesArray })
      });

      const parsedTopologyData = await response.json();
      
      const integratedNodes = parsedTopologyData.nodes.map(node => {
        let zAltitude = 0;
        if (node.group === "System Component") zAltitude = 85;
        if (node.group === "Heavy Component") zAltitude = -85;
        if (node.id === "B.R.I.N.G.E.R Core") zAltitude = 0;
        return { ...node, z: zAltitude };
      });

      setGraphData({ nodes: integratedNodes, links: parsedTopologyData.links });
      setChatLog(prev => [...prev, {
        role: "bringer",
        text: `KNOWLEDGE GRAPH SYNCHRONIZED: Successfully compiled ${filesArray.length} assets inside the current ${renderMode} view.`
      }]);
    } catch (err) {
      setChatLog(prev => [...prev, { role: "bringer", text: "TRANSMISSION ERROR: Payload sync failed." }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerAgentInference = async () => {
    if (!chatInput.trim()) return;
    const userQuery = chatInput;
    setChatLog(prev => [...prev, { role: "user", text: userQuery }]);
    setChatInput("");
    setIsProcessing(true);

    try {
      const response = await fetch('http://localhost:5000/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userQuery, persona: "jarvis", nodesContext: graphData.nodes })
      });
      const result = await response.json();
      setChatLog(prev => [...prev, { role: "bringer", text: result.answer }]);
    } catch (err) {
      setChatLog(prev => [...prev, { role: "bringer", text: "CONNECTION TIMEOUT." }]);
    } finally { setIsProcessing(false); }
  };

  if (!isAuthenticated) {
    return (
      <div style={{ width: "100vw", height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--color-void-black)" }}>
        <div style={{ width: "400px", padding: "30px", border: "1px solid var(--color-brand-grey)", backgroundColor: "var(--color-void-black)", borderRadius: "4px", textAlign: "center" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "var(--color-signal-emerald)", letterSpacing: "2px", marginBottom: "5px" }}>B.R.I.N.G.E.R</h1>
          <p style={{ fontSize: "9px", color: "var(--color-ghost-grey)", letterSpacing: "1px", marginBottom: "25px" }}>COGNITIVE INTERFACE GATEWAY GATE</p>
          
          <form onSubmit={handleLoginSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px", textAlign: "left" }}>
            <div>
              <label style={{ display: "block", fontSize: "10px", color: "var(--color-ghost-grey)", marginBottom: "4px", fontFamily: "monospace" }}>OPERATOR IDENTIFIER</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} style={{ width: "100%", border: "1px solid var(--color-brand-grey)", padding: "8px", fontSize: "12px", backgroundColor: "var(--color-void-black)", color: "var(--color-core-white)", outline: "none", fontFamily: "monospace" }} placeholder="admin" required />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "10px", color: "var(--color-ghost-grey)", marginBottom: "4px", fontFamily: "monospace" }}>SECURITY PASSCODE</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: "100%", border: "1px solid var(--color-brand-grey)", padding: "8px", fontSize: "12px", backgroundColor: "var(--color-void-black)", color: "var(--color-core-white)", outline: "none", fontFamily: "monospace" }} placeholder="password" required />
            </div>
            {authError && <p style={{ fontSize: "10px", color: "var(--color-alert-brown)", fontWeight: "bold", marginTop: "4px", fontFamily: "monospace" }}>{authError}</p>}
            
            <button type="submit" style={{ width: "100%", backgroundColor: "var(--color-signal-emerald)", color: "var(--color-void-black)", fontWeight: "bold", border: "none", padding: "10px", fontSize: "12px", cursor: "pointer", marginTop: "10px", fontFamily: "monospace" }}>
              INITIALIZE INTERFACE COCKPIT
            </button>
          </form>
          <button onClick={() => setIsAuthenticated(true)} style={{ width: "100%", border: "1px solid var(--color-stream-skyblue)", color: "var(--color-stream-skyblue)", backgroundColor: "transparent", fontWeight: "bold", padding: "10px", fontSize: "12px", cursor: "pointer", marginTop: "15px", fontFamily: "monospace" }}>
            BYPASS AUTHENTICATION
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100vw", height: "100vh", backgroundColor: "var(--color-void-black)", overflow: "hidden" }}>
      
      {/* HEADER BAR */}
      <div style={{ display: "flex", width: "100%", padding: "15px 30px", borderBottom: "1px solid var(--color-brand-grey)", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: "20px", fontWeight: "bold", color: "var(--color-signal-emerald)", letterSpacing: "1.5px" }}>B.R.I.N.G.E.R</div>
          <div style={{ fontSize: "9px", color: "var(--color-ghost-grey)", letterSpacing: "1px", fontFamily: "monospace" }}>DYNAMIC COGNITIVE VIEWPORT INTERFACE</div>
        </div>
        <div style={{ fontSize: "10px", color: "var(--color-ghost-grey)", fontFamily: "monospace" }}>RENDER ENGINE: {renderMode} HYBRID PROFILE</div>
      </div>

      <div style={{ display: "flex", flex: 1, width: "100%", overflow: "hidden" }}>
        
        {/* LEFT PANEL */}
        <div style={{ width: "320px", minWidth: "320px", height: "100%", borderRight: "1px solid var(--color-brand-grey)", display: "flex", flexDirection: "column", backgroundColor: "rgba(0,0,0,0.2)" }}>
          <div style={{ padding: "15px 20px", borderBottom: "1px solid var(--color-brand-grey)", display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "10px", color: "var(--color-ghost-grey)", fontWeight: "bold", fontFamily: "monospace" }}>COGNITIVE ENVIRONMENT GEOMETRY</span>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => { setRenderMode("2D"); setSelectedNode(null); }} style={{ flex: 1, padding: "6px", fontSize: "11px", fontWeight: "bold", fontFamily: "monospace", cursor: "pointer", backgroundColor: renderMode === "2D" ? "var(--color-signal-emerald)" : "transparent", color: renderMode === "2D" ? "var(--color-void-black)" : "#ffffff", border: "1px solid var(--color-signal-emerald)", borderRadius: "3px" }}>2D Grid</button>
              <button onClick={() => { setRenderMode("3D"); setSelectedNode(null); }} style={{ flex: 1, padding: "6px", fontSize: "11px", fontWeight: "bold", fontFamily: "monospace", cursor: "pointer", backgroundColor: renderMode === "3D" ? "var(--color-signal-emerald)" : "transparent", color: renderMode === "3D" ? "var(--color-void-black)" : "#ffffff", border: "1px solid var(--color-signal-emerald)", borderRadius: "3px" }}>3D Matrix</button>
            </div>
          </div>

          <div style={{ padding: "20px", borderBottom: "1px solid var(--color-brand-grey)" }}>
            <div style={{ border: "1px dashed var(--color-signal-emerald)", borderRadius: "4px", padding: "18px", textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--color-signal-emerald)", fontWeight: "bold" }}>INGESTION HARVESTER</div>
              <div style={{ fontSize: "9px", color: "var(--color-ghost-grey)", margin: "4px 0 10px 0", fontFamily: "monospace" }}>Drag and drop components here or choose a route:</div>
              <div style={{ display: "flex", justifyContent: "center", gap: "12px" }}>
                <label style={{ cursor: "pointer", fontSize: "10px", color: "var(--color-core-white)", border: "1px solid var(--color-signal-emerald)", padding: "5px 12px", borderRadius: "3px", fontFamily: "monospace" }}>
                  Files Mode
                  <input type="file" multiple style={{ display: "none" }} onChange={(e) => processRawFilesList(e.target.files)} />
                </label>
                <label style={{ cursor: "pointer", fontSize: "10px", color: "var(--color-core-white)", border: "1px solid var(--color-signal-emerald)", padding: "5px 12px", borderRadius: "3px", fontFamily: "monospace" }}>
                  Folder Mode
                  <input type="file" webkitdirectory="" directory="" multiple style={{ display: "none" }} onChange={(e) => processRawFilesList(e.target.files)} />
                </label>
              </div>
            </div>
            {isProcessing && <div style={{ fontSize: "10px", color: "var(--color-stream-skyblue)", marginTop: "10px", textAlign: "center", fontFamily: "monospace" }}>COMPILING PIPELINE CONNECTIONS{loadingDots}</div>}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "15px" }}>
            {chatLog.map((chat, idx) => (
              <div key={idx} style={{ padding: "10px", borderRadius: "4px", border: "1px solid var(--color-brand-grey)", backgroundColor: "rgba(0,0,0,0.5)", marginBottom: "10px" }}>
                <span style={{ display: "block", fontSize: "9px", color: chat.role === 'user' ? "var(--color-stream-skyblue)" : "var(--color-signal-emerald)", fontWeight: "bold", fontFamily: "monospace" }}>
                  {chat.role === 'user' ? ">> OPERATOR MASTER" : ">> B.R.I.N.G.E.R CORE"}
                </span>
                <p style={{ fontSize: "11px", color: "var(--color-core-white)", margin: "4px 0 0 0", fontFamily: "monospace" }}>{chat.text}</p>
              </div>
            ))}
          </div>

          <div style={{ padding: "15px", borderTop: "1px solid var(--color-brand-grey)", display: "flex", gap: "6px" }}>
            <input type="text" style={{ flex: 1, border: "1px solid var(--color-brand-grey)", borderRadius: "4px", padding: "8px 12px", fontSize: "11px", color: "var(--color-core-white)", backgroundColor: "rgba(0,0,0,0.5)", outline: "none", fontFamily: "monospace" }} placeholder="Issue query directives..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && triggerAgentInference()} />
            <button onClick={triggerAgentInference} style={{ backgroundColor: "var(--color-signal-emerald)", color: "var(--color-void-black)", border: "none", borderRadius: "4px", padding: "8px 14px", fontSize: "10px", fontWeight: "bold", cursor: "pointer", fontFamily: "monospace" }}>RUN</button>
          </div>
        </div>

        {/* CENTER VIEWPORT CONTAINER */}
        <div id="canvas-workspace" style={{ flex: 1, height: "100%", position: "relative", backgroundColor: "#000000" }}>
          
          {renderMode === "2D" && (
            <ForceGraph2D
              ref={graphRef}
              width={dimensions.width}
              height={dimensions.height}
              graphData={graphData}
              backgroundColor="#000000"
              linkColor={(link) => {
                const sourceId = typeof link.source === "object" ? link.source.id : link.source;
                const targetId = typeof link.target === "object" ? link.target.id : link.target;
                if (selectedNode && (sourceId === selectedNode.id || targetId === selectedNode.id)) return "rgba(14, 165, 233, 1)";
                return "rgba(16, 185, 129, 0.4)";
              }}
              linkWidth={1.5}
              linkDirectionalArrowLength={0}
              linkDirectionalParticles={(link) => {
                if (!selectedNode) return 2;
                const sourceId = typeof link.source === "object" ? link.source.id : link.source;
                const targetId = typeof link.target === "object" ? link.target.id : link.target;
                return (sourceId === selectedNode.id || targetId === selectedNode.id) ? 6 : 2;
              }}
              linkDirectionalParticleSpeed={0.005}
              linkDirectionalParticleWidth={1.8}
              linkDirectionalParticleColor={(link) => {
                const sourceId = typeof link.source === "object" ? link.source.id : link.source;
                const targetId = typeof link.target === "object" ? link.target.id : link.target;
                return (selectedNode && (sourceId === selectedNode.id || targetId === selectedNode.id)) ? "rgba(14, 165, 233, 1)" : "rgba(16, 185, 129, 1)";
              }}
              nodeCanvasObject={(node, ctx, globalScale) => {
                const isCore = node.id === "B.R.I.N.G.E.R Core";
                const isOperator = node.group === "Operator";
                const isTarget = selectedNode && selectedNode.id === node.id;
                const pointRadius = isCore ? 6 : isOperator ? 5 : 3.5;

                ctx.beginPath();
                ctx.arc(node.x, node.y, pointRadius, 0, Math.PI * 2);
                ctx.fillStyle = "var(--color-stream-skyblue)";
                ctx.fill();

                if (isTarget) {
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, pointRadius + 4, 0, Math.PI * 2);
                  ctx.strokeStyle = "rgba(14, 165, 233, 1)";
                  ctx.lineWidth = 2.0 / globalScale;
                  ctx.stroke();
                }

                let baseFontSize = node.val ? Math.max(10, node.val * 2.2) : 11;
                if (isCore) baseFontSize = 20;
                ctx.font = `${isTarget ? "bold" : "normal"} ${baseFontSize / Math.max(1, globalScale * 0.45)}px 'Share Tech Mono', monospace`;
                ctx.textAlign = "center";

                const nodeStringHash = node.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
                const useTopPosition = nodeStringHash % 2 === 0;
                const plainLabel = node.id.split("/").pop();
                const verticalYOffset = useTopPosition ? node.y - (pointRadius + 6) : node.y + pointRadius + 6;

                if (isTarget) {
                  const calculatedLoc = node.val ? Math.floor(node.val * 14) : 45;
                  const weightLabel = `Weight: ${calculatedLoc} LOC`;
                  
                  ctx.font = `bold ${baseFontSize / Math.max(1, globalScale * 0.45)}px 'Share Tech Mono', monospace`;
                  const tW = ctx.measureText(plainLabel).width;
                  ctx.font = `${(baseFontSize * 0.8) / Math.max(1, globalScale * 0.45)}px 'Share Tech Mono', monospace`;
                  const dW = ctx.measureText(weightLabel).width;
                  
                  const maxW = Math.max(tW, dW) + 16 / globalScale;
                  const boxH = (baseFontSize * 2.2) / globalScale;
                  const boxX = node.x - maxW / 2;
                  const boxY = useTopPosition ? verticalYOffset - boxH : verticalYOffset;

                  ctx.fillStyle = "rgba(0,0,0,0.92)";
                  ctx.fillRect(boxX, boxY, maxW, boxH);
                  ctx.strokeStyle = "rgba(14, 165, 233, 1)";
                  ctx.lineWidth = 1.2 / globalScale;
                  ctx.strokeRect(boxX, boxY, maxW, boxH);

                  ctx.fillStyle = "rgba(14, 165, 233, 1)";
                  ctx.textBaseline = "top";
                  ctx.font = `bold ${baseFontSize / Math.max(1, globalScale * 0.45)}px 'Share Tech Mono', monospace`;
                  ctx.fillText(plainLabel, node.x, boxY + 4 / globalScale);
                  
                  ctx.font = `${(baseFontSize * 0.8) / Math.max(1, globalScale * 0.45)}px 'Share Tech Mono', monospace`;
                  ctx.fillStyle = "rgba(14, 165, 233, 0.75)";
                  ctx.fillText(weightLabel, node.x, boxY + boxH - (baseFontSize * 1.0) / globalScale);
                } else {
                  ctx.textBaseline = useTopPosition ? "bottom" : "top";
                  ctx.fillStyle = "#ffffff";
                  ctx.fillText(plainLabel, node.x, verticalYOffset);
                }
              }}
              onNodeClick={(node) => setSelectedNode(selectedNode?.id === node.id ? null : node)}
              onBackgroundClick={() => setSelectedNode(null)}
            />
          )}

          {renderMode === "3D" && ForceGraph3D && (
  <ForceGraph3D
    ref={graphRef}
    width={dimensions.width}
    height={dimensions.height}
    graphData={graphData}
    backgroundColor="#000000"
    showNavInfo={false}
    warmupTicks={120}
    cooldownTicks={0}
    controlType="orbit" // This makes the zoom feel like a camera orbiting a planet
    minDistance={20}    // Allows you to get right up close to a node
    maxDistance={1200}
    // 1. SYNCED LINK COLORS
    linkColor={(link) => {
      const sourceId = typeof link.source === "object" ? link.source.id : link.source;
      const targetId = typeof link.target === "object" ? link.target.id : link.target;
      return (selectedNode && (sourceId === selectedNode.id || targetId === selectedNode.id)) 
        ? "rgba(14, 165, 233, 1)" 
        : "rgba(16, 185, 129, 0.4)";
    }}
    linkWidth={2}
    // 2. SYNCED PARTICLE EFFECTS
    linkDirectionalParticles={(link) => {
      if (!selectedNode) return 2;
      const sourceId = typeof link.source === "object" ? link.source.id : link.source;
      const targetId = typeof link.target === "object" ? link.target.id : link.target;
      return (sourceId === selectedNode.id || targetId === selectedNode.id) ? 6 : 2;
    }}
    linkDirectionalParticleSpeed={0.005}
    linkDirectionalParticleWidth={1.8}
    linkDirectionalParticleColor={() => "rgba(14, 165, 233, 1)"}
    // 3. SYNCED NODE STYLING
    nodeThreeObject={(node) => {
      const isCore = node.id === "B.R.I.N.G.E.R Core";
      const isTarget = selectedNode && selectedNode.id === node.id;
      const groupContainer = new THREE.Group();
      
      const geometry = new THREE.SphereGeometry(isCore ? 6 : 4, 16, 16);
      const material = new THREE.MeshBasicMaterial({ color: "#0ea5e9" });
      const sphereMesh = new THREE.Mesh(geometry, material);
      groupContainer.add(sphereMesh);

      if (isTarget) {
        const ringGeo = new THREE.TorusGeometry(isCore ? 9 : 6, 0.5, 8, 32);
        const ringMat = new THREE.MeshBasicMaterial({ color: "rgba(14, 165, 233, 1)" });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        groupContainer.add(ring);
      }

      const textCanvas = document.createElement("canvas");
      const ctx = textCanvas.getContext("2d");
      textCanvas.width = 512; textCanvas.height = 256;
      
      const label = node.id.split("/").pop();
      if (isTarget) {
        const weight = `Weight: ${node.val ? Math.floor(node.val * 14) : 45} LOC`;
        ctx.fillStyle = "rgba(0,0,0,0.92)";
        ctx.fillRect(100, 50, 312, 120);
        ctx.strokeStyle = "rgba(14, 165, 233, 1)";
        ctx.strokeRect(100, 50, 312, 120);
        ctx.font = "bold 40px 'Share Tech Mono'";
        ctx.fillStyle = "#0ea5e9";
        ctx.textAlign = "center";
        ctx.fillText(label, 256, 100);
        ctx.font = "30px 'Share Tech Mono'";
        ctx.fillText(weight, 256, 150);
      } else {
        ctx.font = "24px 'Share Tech Mono'";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(label, 256, 128);
      }

      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
        map: new THREE.CanvasTexture(textCanvas),
        depthTest: false,
        transparent: true
      }));
      sprite.renderOrder = 999;
      sprite.scale.set(30, 15, 1);
      groupContainer.add(sprite);
      
      return groupContainer;
    }}
    onNodeClick={(node) => {
      setSelectedNode(selectedNode?.id === node.id ? null : node);
    }}
  />
)}
  // ... your existing onNodeClick and onBackgroundClick ...

              onNodeClick={(node) => {
                setSelectedNode(selectedNode?.id === node.id ? null : node);
                if (graphRef.current && (!selectedNode || selectedNode.id !== node.id)) {
                  const dist = 90;
                  const ratio = 1 + dist / Math.hypot(node.x, node.y, node.z);
                  graphRef.current.cameraPosition({ x: node.x * ratio, y: node.y * ratio, z: node.z * ratio }, node, 1000);
                }
              }}
              onBackgroundClick={() => setSelectedNode(null)}

          {renderMode === "3D" && !ForceGraph3D && (
            <div style={{ color: "var(--color-signal-emerald)", fontSize: "14px", fontFamily: "monospace", fontWeight: "bold", textAlign: "center", marginTop: "40%", letterSpacing: "1px" }}>
              LOADING HARDWARE WEBGL LAYER ASSETS{loadingDots}
            </div>
          )}
        </div>

        {/* RIGHT PANEL - ONTOLOGY LEDGER */}
        <div style={{ width: "280px", minWidth: "280px", height: "100%", borderLeft: "1px solid var(--color-brand-grey)", display: "flex", flexDirection: "column", padding: "20px", overflowY: "auto", backgroundColor: "rgba(0,0,0,0.2)" }}>
          <div style={{ borderBottom: "1px solid var(--color-brand-grey)", paddingBottom: "10px", marginBottom: "15px" }}>
            <div style={{ fontSize: "14px", fontWeight: "bold", color: "var(--color-stream-skyblue)" }}>ONTOLOGY LEDGER</div>
            <div style={{ fontSize: "8px", color: "var(--color-ghost-grey)", fontFamily: "monospace" }}>REAL-TIME {renderMode} VISUALIZATION PROPERTIES</div>
          </div>

          <div style={{ marginBottom: "20px", padding: "10px", border: "1px solid var(--color-brand-grey)", backgroundColor: "rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: "10px", fontWeight: "bold", color: "var(--color-core-white)", marginBottom: "4px", fontFamily: "monospace" }}>SELECTED ACTIVE ENTITY</div>
            {selectedNode ? (
              <div>
                <p style={{ fontSize: "12px", color: "var(--color-signal-emerald)", fontWeight: "bold" }}>{selectedNode.id}</p>
                <p style={{ fontSize: "9px", color: "var(--color-ghost-grey)", fontFamily: "monospace", marginTop: "2px" }}>Class Group: {selectedNode.group}</p>
                <p style={{ fontSize: "10px", color: "var(--color-core-white)", marginTop: "6px", fontFamily: "monospace", lineHeight: "1.3" }}>{selectedNode.summary}</p>
              </div>
            ) : (
              <p style={{ fontSize: "10px", color: "var(--color-ghost-grey)", fontStyle: "italic", fontFamily: "monospace" }}>Select a node inside the workspace panel...</p>
            )}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <div style={{ fontSize: "10px", fontWeight: "bold", color: "var(--color-signal-emerald)", marginBottom: "6px", fontFamily: "monospace" }}>INDEXED ENTITIES ({graphData.nodes.length})</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "160px", overflowY: "auto", border: "1px solid rgba(100,116,139,0.15)", padding: "6px" }}>
                {graphData.nodes.map((n, i) => (
                  <div key={i} onClick={() => { setSelectedNode(selectedNode?.id === n.id ? null : n); }} style={{ fontSize: "10px", color: "var(--color-core-white)", fontFamily: "monospace", padding: "4px", background: selectedNode?.id === n.id ? "rgba(14,165,233,0.15)" : "transparent", cursor: "pointer" }}>
                    • [{n.group || "ASSET"}] {n.id.split("/").pop()}
                  </div>
                ))}
              </div>
            </div>

            {/* 🔗 FULL RELATIONSHIP MAPPING LEDGER RESTORED */}
            <div>
              <div style={{ fontSize: "10px", fontWeight: "bold", color: "var(--color-stream-skyblue)", marginBottom: "6px", fontFamily: "monospace" }}>
                MAPPED BRIDGES AND RELATIONSHIPS ({graphData.links.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "180px", overflowY: "auto", border: "1px solid rgba(100,116,139,0.15)", padding: "6px" }}>
                {graphData.links.map((l, i) => {
                  const srcName = typeof l.source === 'object' ? l.source.id : l.source;
                  const tgtName = typeof l.target === 'object' ? l.target.id : l.target;
                  return (
                    <div key={i} style={{ fontSize: "9px", color: "var(--color-ghost-grey)", fontFamily: "monospace", padding: "3px" }}>
                      <span style={{ color: "var(--color-core-white)" }}>{srcName.split("/").pop()}</span> 
                      <span style={{ color: "var(--color-alert-brown)", fontWeight: "bold" }}> -[{l.type || "BRIDGES"}]-&gt; </span> 
                      <span style={{ color: "var(--color-signal-emerald)" }}>{tgtName.split("/").pop()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}