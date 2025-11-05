import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
// +++ We need to import useSigma from the core library +++
import { SigmaContainer, ControlsContainer, ZoomControl, FullScreenControl, useSigma } from "@react-sigma/core";
import { useLayoutForceAtlas2 } from "@react-sigma/layout-forceatlas2";
import Graph from "graphology";

/**
 * This component runs the layout algorithm.
 */
const ForceAtlas2Layout = () => {
  useLayoutForceAtlas2({ settings: { gravity: 1 }, timeout: 2000 });
  return null;
};

/**
 * +++ NEW COMPONENT +++
 * This component will handle camera events, like resetting it to frame the graph.
 */
const GraphEventsController = () => {
  const sigma = useSigma();
  const [draggedNode, setDraggedNode] = useState(null);

  useEffect(() => {
    // Wait for the graph to be loaded and the layout to run before resetting the camera
    const timer = setTimeout(() => {
      sigma.camera.animatedReset({ duration: 500 });
    }, 2100); // A bit longer than the layout timeout

    // Register drag events
    sigma.on("downNode", (e) => setDraggedNode(e.node));
    sigma.on("mouseup", () => setDraggedNode(null));
    sigma.on("mousemove", (e) => {
      if (draggedNode) {
        // Get new position of node
        const pos = sigma.viewportToGraph(e);
        sigma.getGraph().setNodeAttribute(draggedNode, "x", pos.x);
        sigma.getGraph().setNodeAttribute(draggedNode, "y", pos.y);
      }
    });

    return () => clearTimeout(timer);
  }, [sigma, draggedNode]);

  return null;
};


const GraphScreen = () => {
    const location = useLocation();
    const [graphData, setGraphData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { startDate, endDate, minAmount } = location.state || {};

    useEffect(() => {
        if (startDate && endDate) {
            setLoading(true);
            setError('');
            fetch('/api/graph', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start_date: startDate,
                    end_date: endDate,
                    min_amount: parseFloat(minAmount)
                }),
            })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                return response.json();
            })
            .then(data => {
                console.log("--- FRONTEND LOG 1: Data Received ---");
                console.log(`Received ${data.nodes.length} nodes and ${data.edges.length} edges.`);
                setGraphData(data);
                setLoading(false);
            })
            .catch(error => {
                console.error('Error fetching graph data:', error);
                setError('Failed to fetch graph data. Is the backend running?');
                setLoading(false);
            });
        }
    }, [startDate, endDate, minAmount]);

    const graph = useMemo(() => {
        if (!graphData) return null;
        const g = new Graph({ multi: true });
        graphData.nodes.forEach(node => {
            if (!g.hasNode(node.key)) {
                g.addNode(node.key, { label: `Account ${node.key}`, x: Math.random() * 100, y: Math.random() * 100, size: 5 });
            }
        });
        graphData.edges.forEach(edge => {
            if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
                g.addEdge(edge.source, edge.target, { size: 2, type: 'arrow' });
            }
        });
        console.log("--- FRONTEND LOG 2: Graph Object Created ---");
        console.log(`Graphology object has ${g.order} nodes and ${g.size} edges.`);
        return g;
    }, [graphData]);

    if (!location.state) return (<div><h2>No filters selected.</h2><Link to="/">Go back</Link></div>);
    if (loading) return <div>Loading graph data...</div>;
    if (error) return <div><p style={{color: 'red'}}>{error}</p><Link to="/">Go Back</Link></div>;
    if (!graph || graph.order === 0) return <div><p>No data found for the selected filters.</p><Link to="/">Go Back</Link></div>;

    return (
        <div style={{ height: "100vh", width: "100vw", position: 'relative' }}>
             <Link to="/" style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000, background: 'white', padding: '5px', border: '1px solid black', textDecoration: 'none' }}>
                Back to Filters
            </Link>
            <SigmaContainer graph={graph} style={{ height: "100%", width: "100%" }} settings={{ allowInvalidContainer: true, renderEdgeLabels: true }}>
                <ForceAtlas2Layout />
                {/* +++ Add the new camera controller here +++ */}
                <GraphEventsController />
                <ControlsContainer position={"bottom-right"}>
                    <ZoomControl />
                    <FullScreenControl />
                </ControlsContainer>
            </SigmaContainer>
        </div>
    );
};

export default GraphScreen;