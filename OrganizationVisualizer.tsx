import React from 'react';
import { FaPlus, FaLink, FaTrash, FaUser, FaRedo, FaSearchPlus, FaSearchMinus, FaHome, FaTimes } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import * as d3 from 'd3-force';

// Type declarations for better TypeScript support
declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
    DeviceMotionEvent?: {
      requestPermission?: () => Promise<string>;
    };
  }
  
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}

// Define types for better type safety
interface Node {
  id: string;
  title: string;
  type: 'person' | 'department' | 'cluster';
  department?: string;
  role?: string;
  status?: 'active' | 'away' | 'offline';
  x: number;
  y: number;
  color: string;
  description?: string;
  nodeCount?: number;
  nodes?: Node[];
  clusterSize?: number;
}

interface Connection {
  id: string;
  source: string | Node;
  target: string | Node;
  temporary: boolean;
  department?: string;
}

interface FormData {
  title: string;
  type: 'person' | 'department';
  color: string;
  description: string;
  department: string;
  role: string;
  status: 'active' | 'away' | 'offline';
}

// Enhanced bundle type definition for edge bundling
interface EdgeBundle {
  controlPoint: { x: number; y: number };
  connections: Array<Connection & { index: number }>;
  department?: string;
  direction: number;
}

// Bundle map type for better type safety
type BundleMap = Map<string, EdgeBundle>;

// Use default system fonts instead of custom Poppins
const fontStyle = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
};

/**
 * Enhanced haptic feedback system with fallback mechanisms for mobile devices.
 * 
 * This system provides tactile feedback to enhance user experience on mobile devices
 * by triggering device vibrations or audio feedback when users perform actions.
 * 
 * Priority order for feedback methods:
 * 1. Native Vibration API (most reliable and responsive)
 * 2. Web Audio API fallback for iOS devices (where Vibration API is restricted)
 * 3. Graceful degradation (no feedback) for unsupported devices
 * 
 * Different feedback patterns are used for different user actions:
 * - nodeCreate: Short vibration for creating new nodes
 * - connection: Double-tap pattern for establishing connections
 * - success: Longer pattern for successful operations
 * - light: Minimal feedback for subtle interactions
 * 
 * @param type - The type of haptic feedback to trigger
 */
const triggerHapticFeedback = (type: 'default' | 'nodeCreate' | 'connection' | 'success' | 'light' = 'default') => {
  try {
    // Define vibration patterns for different user actions
    // Each pattern creates a distinct tactile sensation
    const patterns: Record<string, number | number[]> = {
      default: 50,                    // Standard feedback for general interactions
      nodeCreate: [30],              // Short vibration for node creation
      connection: [20, 10, 20],      // Double-tap pattern for connections
      success: [100, 50, 100],       // Success confirmation pattern
      light: 10                      // Minimal feedback for subtle interactions
    };
    
    const pattern = patterns[type] || patterns.default;
    
    // Method 1: Native Vibration API (Primary method - most reliable)
    if (tryNativeVibration(pattern)) {
      console.log(`Native haptic feedback: ${type}`);
      return;
    }
    
    // Method 2: Web Audio API Fallback (iOS devices)
    if (tryAudioFeedback(type)) {
      console.log(`Audio haptic feedback: ${type}`);
      return;
    }
    
    // Method 3: Graceful degradation for unsupported devices
    console.log(`No haptic feedback available for: ${type}`);
    
  } catch (error) {
    console.log('Haptic feedback failed:', error);
  }
};

/**
 * Attempts to use the native Vibration API for haptic feedback.
 * 
 * This is the preferred method as it provides the most responsive
 * and battery-efficient tactile feedback on supported devices.
 * 
 * @param pattern - Vibration pattern to execute (single duration or array of durations)
 * @returns true if successful, false otherwise
 */
const tryNativeVibration = (pattern: number | number[]): boolean => {
  // Check if Vibration API is available and functional
  if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
      return true;
    } catch {
      return false;
    }
  }
  return false;
};

/**
 * Fallback haptic feedback using Web Audio API for iOS devices.
 * 
 * Creates subtle audio tones that can be felt through device speakers
 * or headphones, providing tactile feedback when native vibration
 * is not available (common on iOS devices).
 * 
 * Uses different frequencies and durations to create distinct sensations
 * that mimic different types of haptic feedback.
 * 
 * @param type - The type of feedback to generate
 * @returns true if successful, false otherwise
 */
const tryAudioFeedback = (type: 'default' | 'nodeCreate' | 'connection' | 'success' | 'light'): boolean => {
  try {
    // Check if we're likely on an iOS device (has DeviceMotionEvent)
    if (!window.DeviceMotionEvent) {
      return false;
    }
    
    // Create audio context with fallback for different browsers
    const AudioContextClass = window.AudioContext || window.webkitAudioContext || AudioContext;
    if (!AudioContextClass) {
      return false;
    }
    
    const audioContext = new AudioContextClass();
    
    // Create audio nodes for generating the feedback tone
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    // Connect the audio chain: oscillator → gain → output
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Configure audio parameters based on feedback type
    const audioConfig = getAudioConfig(type);
    
    // Set up the audio parameters for the feedback tone
    oscillator.frequency.setValueAtTime(audioConfig.frequency, audioContext.currentTime);
    gainNode.gain.setValueAtTime(audioConfig.volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + audioConfig.duration);
    
    // Play the audio feedback
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + audioConfig.duration);
    
    return true;
    
  } catch (error) {
    console.log('Audio feedback failed:', error);
    return false;
  }
};

/**
 * Audio configuration for different feedback types.
 * 
 * Uses different frequencies and durations to create distinct sensations
 * that provide meaningful tactile feedback for different user actions.
 * 
 * Frequency ranges:
 * - 400-600 Hz: Lower frequencies for subtle feedback
 * - 800-1200 Hz: Higher frequencies for more noticeable feedback
 * 
 * Duration ranges:
 * - 0.01-0.05s: Quick feedback for immediate actions
 * - 0.08s: Longer feedback for significant actions
 */
const getAudioConfig = (type: 'default' | 'nodeCreate' | 'connection' | 'success' | 'light') => {
  const configs = {
    default: { frequency: 800, duration: 0.05, volume: 0.1 },
    nodeCreate: { frequency: 600, duration: 0.03, volume: 0.08 },
    connection: { frequency: 1000, duration: 0.04, volume: 0.12 },
    success: { frequency: 1200, duration: 0.08, volume: 0.15 },
    light: { frequency: 400, duration: 0.01, volume: 0.05 }
  };
  
  return configs[type] || configs.default;
};

// Custom hook for force-directed layout
/**
 * Custom React hook that manages the force-directed graph layout simulation.
 * 
 * This hook uses D3's force simulation to create an organic, physics-based layout
 * where nodes repel each other and connections act as springs pulling nodes together.
 * 
 * Key features:
 * - Automatic positioning of nodes using physics simulation
 * - Collision detection to prevent node overlap
 * - Link forces to maintain connection distances
 * - Drag interaction support with position fixing
 * - Infinite workspace support with viewport-relative positioning
 * 
 * @param nodes - Array of nodes to position
 * @param connections - Array of connections between nodes
 * @param width - Workspace width
 * @param height - Workspace height
 * @param draggedNode - Currently dragged node (if any)
 * @returns Object containing layout nodes, restart function, and simulation instance
 */
const useForceLayout = (nodes: Node[], connections: Connection[], width: number, height: number, draggedNode: Node | null = null) => {
  const [simulation, setSimulation] = React.useState<d3.Simulation<any, undefined> | null>(null);
  const [layoutNodes, setLayoutNodes] = React.useState<Node[]>([]);
  const draggedNodeRef = React.useRef<Node | null>(draggedNode);
  
  // Update ref when draggedNode changes
  React.useEffect(() => {
    draggedNodeRef.current = draggedNode;
  }, [draggedNode]);

  React.useEffect(() => {
    console.log('useForceLayout effect triggered - nodes:', nodes.length, 'connections:', connections.length);
    if (nodes.length === 0) {
      setLayoutNodes([]);
      if (simulation) {
        simulation.stop();
        setSimulation(null);
      }
      return;
    }

    // Create simulation nodes with required properties for D3 force simulation
    // Use viewport-relative positioning for new nodes in infinite workspace
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight - 80;
    const simNodes = nodes.map(node => ({
      ...node,
      x: node.x || Math.random() * viewportWidth,
      y: node.y || Math.random() * viewportHeight,
      vx: 0, // Velocity X component
      vy: 0  // Velocity Y component
    }));

    // Set layout nodes immediately to ensure they're available for rendering
    setLayoutNodes(simNodes);

    // Create force simulation with infinite workspace support
    // Use viewport center as the simulation center for better initial positioning
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = (window.innerHeight - 80) / 2;
    
    const sim = d3.forceSimulation(simNodes)
      // Repulsive force between all nodes (negative strength = repulsion)
      .force('charge', d3.forceManyBody().strength(-800))
      // Center force pulls nodes toward the viewport center
      .force('center', d3.forceCenter(viewportCenterX, viewportCenterY))
      // Collision detection prevents node overlap
      .force('collision', d3.forceCollide().radius(120))
      // Simulation parameters for smooth animation
      .alphaDecay(0.01)    // How quickly the simulation cools down
      .velocityDecay(0.5)  // How quickly nodes lose velocity (friction)
      .alpha(0.1);         // Initial simulation energy

    // Add link force if connections exist
    if (connections && connections.length > 0) {
      // Create a copy of connections to avoid D3 mutating the original array
      const connectionsCopy = connections.map(conn => ({ ...conn }));
      sim.force('link', d3.forceLink(connectionsCopy)
        .id((d: any) => d.id)  // How to identify nodes
        .distance(200)         // Ideal distance between connected nodes
        .strength(0.3)         // How strongly connections pull nodes together
      );
    }

    // Update positions on each simulation tick (only when not dragging)
    sim.on('tick', () => {
      if (!draggedNodeRef.current) {
        setLayoutNodes((prevNodes: Node[]) => {
          // Always update if prevNodes is empty or if positions have actually changed
          if (prevNodes.length === 0) {
            return [...simNodes];
          }
          
          // Check if any node positions have changed to avoid unnecessary re-renders
          const hasChanged = prevNodes.some((node: Node, index: number) => 
            node.x !== simNodes[index]?.x || node.y !== simNodes[index]?.y
          );
          return hasChanged ? [...simNodes] : prevNodes;
        });
      }
    });

    setSimulation(sim);

    // Cleanup: stop simulation when component unmounts or dependencies change
    return () => {
      sim.stop();
    };
  }, [nodes, connections, width, height]);

  // Update simulation when connections change
  React.useEffect(() => {
    if (!simulation || nodes.length === 0) return;

    if (connections && connections.length > 0) {
      // Verify that all connection nodes exist before adding to simulation
      const validConnections = connections.filter(conn => {
        const sourceExists = nodes.some(node => node.id === conn.source);
        const targetExists = nodes.some(node => node.id === conn.target);
        if (!sourceExists || !targetExists) {
          console.warn('Invalid connection found:', conn, 'sourceExists:', sourceExists, 'targetExists:', targetExists);
        }
        return sourceExists && targetExists;
      });
      
      if (validConnections.length > 0) {
         // Create a copy of connections to avoid D3 mutating the original array
         const connectionsCopy = validConnections.map(conn => ({ ...conn }));
         simulation.force('link', d3.forceLink(connectionsCopy)
           .id((d: any) => d.id)
           .distance(200)
           .strength(0.3)
         );
      } else {
        simulation.force('link', null);
      }
    } else {
      simulation.force('link', null);
    }

    // Don't restart simulation to prevent connection flickering
  }, [connections, simulation]);

  /**
   * Restarts the force simulation with full energy
   * Useful for resetting the layout or when major changes occur
   */
  const restartSimulation = () => {
    if (simulation) {
      simulation.alpha(1).restart();
    }
  };

  return { layoutNodes, restartSimulation, simulation };
};

const Header = () => {
  return (
    <header className="bg-gray-800 shadow-lg py-3 px-4 sm:py-4 sm:px-8 flex justify-center items-center border-b border-gray-700">
      <h1 className="text-lg sm:text-2xl font-semibold text-white">Organization Chart</h1>
    </header>
  );
};

// Node Creation Modal Component
const NodeCreationModal = ({ isOpen, onClose, onCreateNode }: {
  isOpen: boolean;
  onClose: () => void;
  onCreateNode: (nodeData: any) => void;
}) => {
  const [formData, setFormData] = React.useState({
    title: '',
    type: 'person',
    color: '#3B82F6',
    description: '',
    department: '',
    role: '',
    status: 'active'
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    
    const nodeData = {
      ...formData,
      id: Date.now().toString()
    };
    
    // Close modal first, then create node
    onClose();
    onCreateNode(nodeData);
    setFormData({
      title: '',
      type: 'person',
      color: '#3B82F6',
      description: '',
      department: '',
      role: '',
      status: 'active'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-black bg-opacity-50">
      <div className="bg-gray-800 rounded-lg p-4 w-full max-w-sm mx-auto border border-gray-600 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white">Create New Node</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <FaTimes className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-600 bg-gray-700 text-white text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter node title"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({ ...formData, type: e.target.value as 'person' | 'department' })}
              className="w-full px-3 py-2 border border-gray-600 bg-gray-700 text-white text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="person">Person</option>
              <option value="department">Department</option>
            </select>
          </div>
          

          
          {formData.type === 'person' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                   Department
                 </label>
                 <input
                  type="text"
                  value={formData.department}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, department: e.target.value})}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Engineering, Marketing"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                   Role/Position
                 </label>
                 <input
                  type="text"
                  value={formData.role}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, role: e.target.value})}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Senior Developer, Manager"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                   Status
                 </label>
                 <select
                   value={formData.status}
                   onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({ ...formData, status: e.target.value as 'active' | 'away' | 'offline' })}
                   className="w-full px-3 py-2 border border-gray-600 bg-gray-700 text-white text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="active">Active</option>
                  <option value="away">Away</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Color
            </label>
            <div className="flex items-center space-x-3">
              <input
                type="color"
                value={formData.color}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, color: e.target.value})}
                className="w-12 h-10 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-gray-400 text-sm">Choose node color</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={3}
              placeholder="Enter description (optional)"
            />
          </div>
          

          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              Create Node
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Floating Action Button Component
const FloatingButton = ({ onShowConnectionInstruction, onZoomIn, onZoomOut, onResetView, onFitToScreen, onToggleDeleteMode, isDeleteMode, onCreateNode }: {
  onShowConnectionInstruction: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onFitToScreen: () => void;
  onToggleDeleteMode: () => void;
  isDeleteMode: boolean;
  onCreateNode: (nodeData: any) => void;
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const handleCreateNode = () => {
    setIsModalOpen(true);
    setIsOpen(false);
  };

  const handleNodeCreation = (nodeData: any) => {
    onCreateNode(nodeData);
    setIsModalOpen(false);
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };



  const handleActionClick = (label: string) => {
    if (label === 'Add Node') {
      handleCreateNode();
    } else if (label === 'Connect Nodes') {
      onShowConnectionInstruction();
      // Don't close menu for connection mode
    } else if (label === 'Zoom In') {
      onZoomIn();
      // Don't close menu for zoom actions
    } else if (label === 'Zoom Out') {
      onZoomOut();
      // Don't close menu for zoom actions
    } else if (label === 'Reset View') {
      onResetView();
      // Don't close menu for view actions
    } else if (label === 'Fit to Screen') {
      onFitToScreen();
      // Don't close menu for view actions
    } else if (label === 'Eliminate') {
      onToggleDeleteMode();
      // Don't close menu for delete mode toggle
    } else if (label === 'Close Menu') {
      toggleMenu();
    } else {
      console.log(`${label} clicked`);
      // Don't close menu for other actions
    }
  };

  const actionButtons = [
    {
      label: "Add Node",
      icon: <FaPlus className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Connect Nodes",
      icon: <FaLink className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Zoom In",
      icon: <FaSearchPlus className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Zoom Out",
      icon: <FaSearchMinus className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Reset View",
      icon: <FaHome className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Fit to Screen",
      icon: <FaSearchPlus className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Eliminate",
      icon: <FaTrash className="h-4 w-4 sm:h-5 sm:w-5" />
    },
    {
      label: "Close Menu",
      icon: <FaTimes className="h-4 w-4 sm:h-5 sm:w-5" />
    }
  ];

  return (
    <>
      <div className="fixed bottom-2 right-2 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      {/* Action Buttons */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            className="absolute bottom-20 right-0 flex flex-col space-y-3 mb-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
            style={{
              // Extra padding for thumb reach on mobile
              paddingBottom: '8px',
              paddingRight: '4px',
              width: 'min-content',
              alignItems: 'flex-end',
            }}
          >
            {actionButtons.map((button, index) => (
              <motion.div
                key={index}
                className="flex items-center space-x-3 relative"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.08,
                  ease: "easeOut"
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <AnimatePresence>
                  {hoveredIndex === index && (
                    <motion.span 
                      className="bg-gray-800 text-white px-3 py-2 rounded-lg text-sm whitespace-nowrap shadow-lg absolute right-16 top-1/2 transform -translate-y-1/2 z-10"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {button.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                <motion.button
                  className={`p-4 sm:p-5 rounded-full shadow-lg hover:shadow-xl border focus:outline-none focus:ring-2 transition-all duration-200 ${
                    button.label === 'Eliminate' && isDeleteMode 
                      ? 'bg-red-500 hover:bg-red-600 text-white border-red-500 focus:ring-red-300'
                      : button.label === 'Close Menu'
                      ? 'bg-gray-600 hover:bg-gray-700 text-white border-gray-600 focus:ring-gray-300'
                      : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-200 focus:ring-blue-300'
                  }`}
                  aria-label={button.label}
                  onClick={() => handleActionClick(button.label)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  style={{ minWidth: '56px', minHeight: '56px', marginBottom: '2px', marginTop: '2px', touchAction: 'manipulation' }}
                >
                  {button.icon}
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Main Floating Button */}
      <motion.button
        onClick={toggleMenu}
        className="bg-blue-500 hover:bg-blue-600 text-white p-5 sm:p-6 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-300 transition-all duration-200"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        animate={{ rotate: isOpen ? 45 : 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
        style={{ minWidth: '64px', minHeight: '64px', marginBottom: '8px', touchAction: 'manipulation' }}
      >
        <FaPlus className="h-7 w-7 sm:h-8 sm:w-8" />
      </motion.button>
      </div>
      
      <NodeCreationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreateNode={handleNodeCreation}
      />
    </>
  );
};

/**
 * Organization Visualizer - Interactive Force-Directed Graph Application
 * 
 * A comprehensive React/TypeScript application for visualizing organizational structures
 * with advanced interactive features optimized for mobile devices.
 * 
 * Key Features:
 * 
 * Core Functionality:
 * - Force-directed graph layout using D3.js physics simulation
 * - Interactive node creation, connection, and deletion
 * - Smart clustering by department with automatic activation
 * - Edge bundling for reduced visual clutter
 * - Infinite workspace with pan and zoom capabilities
 * 
 * Mobile Optimization:
 * - Thumb-friendly floating action button with expandable menu
 * - Pinch-to-zoom and touch panning gestures
 * - Haptic feedback system with fallback mechanisms
 * - Responsive design with mobile-first approach
 * - Touch-optimized node interaction areas
 * 
 * Visual Enhancements:
 * - Department-based color coding system
 * - Smooth animations using Framer Motion
 * - Dynamic cluster sizing based on node count
 * - Connection bundling with visual feedback
 * - Status indicators for different interaction modes
 * 
 * Technical Implementation:
 * - TypeScript for type safety and better development experience
 * - Custom React hooks for force layout management
 * - Modular component architecture
 * - Comprehensive error handling and fallbacks
 * - Performance optimizations for large datasets
 * 
 * Data Management:
 * - Real-time node and connection state management
 * - Automatic layout recalculation on data changes
 * - Collision detection and prevention
 * - Temporary connection system with permanent conversion
 * 
 * User Interaction:
 * - Multiple interaction modes (normal, connection, delete)
 * - Keyboard shortcuts for mode cancellation
 * - Visual feedback for all user actions
 * - Intuitive gesture-based navigation
 * 
 * This application demonstrates modern web development practices with a focus on
 * mobile usability, performance, and user experience.
 */
function App() {
  const [isDeleteMode, setIsDeleteMode] = React.useState(false);
  const [isConnectionMode, setIsConnectionMode] = React.useState(false);
  const [selectedSourceNode, setSelectedSourceNode] = React.useState<any>(null);
  const [connectionStep, setConnectionStep] = React.useState(0); // 0: inactive, 1: select source, 2: select target
  const [zoomLevel, setZoomLevel] = React.useState(1);
  const [showClusters, setShowClusters] = React.useState(false);
  const [pinchCenter, setPinchCenter] = React.useState<{x: number, y: number} | null>(null);
  const [showTemporaryToast, setShowTemporaryToast] = React.useState(false);
  const [lastTouchDistance, setLastTouchDistance] = React.useState<number | null>(null);
  const [isPanning, setIsPanning] = React.useState(false);
  const [panStart, setPanStart] = React.useState({ x: 0, y: 0 });
  
  // Debounced zoom update for smoother performance
  const [debouncedZoomLevel, setDebouncedZoomLevel] = React.useState(1);
  const zoomTimeoutRef = React.useRef<number | null>(null);

  // Update debounced zoom level with delay
  React.useEffect(() => {
    if (zoomTimeoutRef.current) {
      clearTimeout(zoomTimeoutRef.current);
    }
    
    zoomTimeoutRef.current = window.setTimeout(() => {
      setDebouncedZoomLevel(zoomLevel);
    }, 50); // 50ms delay for smooth updates
    
    return () => {
      if (zoomTimeoutRef.current) {
        clearTimeout(zoomTimeoutRef.current);
      }
    };
  }, [zoomLevel]);

  // Department color mapping
  const departmentColors: Record<string, string> = {
    'Executive': '#1f2937',       // Dark Gray
    'Engineering': '#3b82f6',     // Blue
    'HR': '#10b981',              // Green
    'Finance': '#f59e0b',         // Amber
    'Marketing': '#ef4444',       // Red
    'Sales': '#8b5cf6',           // Purple
    'Operations': '#06b6d4',      // Cyan
    'Legal': '#84cc16',           // Lime
    'IT': '#6366f1',              // Indigo
    'Design': '#ec4899',          // Pink
    'Research': '#f97316',        // Orange
    'default': '#6b7280'          // Gray for undefined departments
  };

  // Function to get color by department
  const getColorByDepartment = (department: string, nodeType: string): string => {
    if (nodeType === 'department') {
      // Department nodes get a darker shade
      const baseColor = departmentColors[department] || departmentColors.default;
      return baseColor;
    }
    // Person nodes get the department color
    return departmentColors[department] || departmentColors.default;
  };
  const [nodes, setNodes] = React.useState<Node[]>([
    {
      id: 'ceo-1',
      title: 'Zain Passaponeldi Arcand',
      type: 'person',
      department: 'Executive',
      role: 'CEO',
      status: 'active',
      x: 400,
      y: 150,
      color: getColorByDepartment('Executive', 'person')
    },
    // Engineering Department
    {
      id: 'eng-1',
      title: 'Gustavo Dias',
      type: 'person',
      department: 'Engineering',
      role: 'Frontend Developer',
      status: 'active',
      x: 250,
      y: 350,
      color: getColorByDepartment('Engineering', 'person')
    },
    {
      id: 'eng-2',
      title: 'Phillip Philips',
      type: 'person',
      department: 'Engineering',
      role: 'Backend Developer',
      status: 'active',
      x: 550,
      y: 350,
      color: getColorByDepartment('Engineering', 'person')
    },
    {
      id: 'eng-3',
      title: 'Maria Santos',
      type: 'person',
      department: 'Engineering',
      role: 'DevOps Engineer',
      status: 'active',
      x: 400,
      y: 400,
      color: getColorByDepartment('Engineering', 'person')
    },
    {
      id: 'dept-eng',
      title: 'Engineering Department',
      type: 'department',
      department: 'Engineering',
      description: 'Responsible for software development, system architecture, and technical innovation across all company products.',
      x: 400,
      y: 500,
      color: getColorByDepartment('Engineering', 'department')
    },
    // HR Department
    {
      id: 'hr-1',
      title: 'Sarah Johnson',
      type: 'person',
      department: 'HR',
      role: 'HR Manager',
      status: 'active',
      x: 150,
      y: 600,
      color: getColorByDepartment('HR', 'person')
    },
    {
      id: 'hr-2',
      title: 'Mike Wilson',
      type: 'person',
      department: 'HR',
      role: 'Recruiter',
      status: 'active',
      x: 300,
      y: 650,
      color: getColorByDepartment('HR', 'person')
    },
    {
      id: 'dept-hr',
      title: 'Human Resources',
      type: 'department',
      department: 'HR',
      description: 'Manages employee relations, recruitment, and organizational development.',
      x: 200,
      y: 750,
      color: getColorByDepartment('HR', 'department')
    },
    // Finance Department
    {
      id: 'fin-1',
      title: 'Robert Chen',
      type: 'person',
      department: 'Finance',
      role: 'CFO',
      status: 'active',
      x: 650,
      y: 600,
      color: getColorByDepartment('Finance', 'person')
    },
    {
      id: 'fin-2',
      title: 'Lisa Garcia',
      type: 'person',
      department: 'Finance',
      role: 'Financial Analyst',
      status: 'active',
      x: 750,
      y: 650,
      color: getColorByDepartment('Finance', 'person')
    },
    {
      id: 'dept-fin',
      title: 'Finance Department',
      type: 'department',
      department: 'Finance',
      description: 'Handles financial planning, budgeting, and fiscal management.',
      x: 700,
      y: 750,
      color: getColorByDepartment('Finance', 'department')
    },
    // Marketing Department
    {
      id: 'mkt-1',
      title: 'Emma Davis',
      type: 'person',
      department: 'Marketing',
      role: 'Marketing Director',
      status: 'active',
      x: 100,
      y: 400,
      color: getColorByDepartment('Marketing', 'person')
    },
    {
      id: 'mkt-2',
      title: 'Alex Rodriguez',
      type: 'person',
      department: 'Marketing',
      role: 'Content Specialist',
      status: 'away',
      x: 50,
      y: 500,
      color: getColorByDepartment('Marketing', 'person')
    },
    {
      id: 'dept-mkt',
      title: 'Marketing Department',
      type: 'department',
      department: 'Marketing',
      description: 'Develops marketing strategies and manages brand communications.',
      x: 100,
      y: 550,
      color: getColorByDepartment('Marketing', 'department')
    }
  ]);
  const [connections, setConnections] = React.useState<Connection[]>([
    // CEO connections to departments
    {
      id: 'conn-1',
      source: 'ceo-1',
      target: 'dept-eng',
      temporary: false
    },
    {
      id: 'conn-2',
      source: 'ceo-1',
      target: 'dept-hr',
      temporary: false
    },
    {
      id: 'conn-3',
      source: 'ceo-1',
      target: 'dept-fin',
      temporary: false
    },
    {
      id: 'conn-4',
      source: 'ceo-1',
      target: 'dept-mkt',
      temporary: false
    },
    // Engineering department connections
    {
      id: 'conn-5',
      source: 'eng-1',
      target: 'dept-eng',
      temporary: false
    },
    {
      id: 'conn-6',
      source: 'eng-2',
      target: 'dept-eng',
      temporary: false
    },
    {
      id: 'conn-7',
      source: 'eng-3',
      target: 'dept-eng',
      temporary: false
    },
    // HR department connections
    {
      id: 'conn-8',
      source: 'hr-1',
      target: 'dept-hr',
      temporary: false
    },
    {
      id: 'conn-9',
      source: 'hr-2',
      target: 'dept-hr',
      temporary: false
    },
    // Finance department connections
    {
      id: 'conn-10',
      source: 'fin-1',
      target: 'dept-fin',
      temporary: false
    },
    {
      id: 'conn-11',
      source: 'fin-2',
      target: 'dept-fin',
      temporary: false
    },
    // Marketing department connections
    {
      id: 'conn-12',
      source: 'mkt-1',
      target: 'dept-mkt',
      temporary: false
    },
    {
      id: 'conn-13',
      source: 'mkt-2',
      target: 'dept-mkt',
      temporary: false
    }
  ]);
  const [draggedNode, setDraggedNode] = React.useState<Node | null>(null);
  const [dragOffset, setDragOffset] = React.useState({ x: 0, y: 0 });
  const [panOffset, setPanOffset] = React.useState({ x: 0, y: 0 });
  // Infinite workspace - fixed size
  const [workspaceSize, setWorkspaceSize] = React.useState({ 
    width: 15000, 
    height: 15000 
  });

  // Use force-directed layout
  const { layoutNodes, restartSimulation, simulation } = useForceLayout(nodes, connections, workspaceSize.width, workspaceSize.height, draggedNode);

  // Track if initial centering has been applied
  const [hasCentered, setHasCentered] = React.useState(false);

  // Initial settling phase: wait for simulation to stabilize, then center/fit graph
  React.useEffect(() => {
    if (layoutNodes.length > 0 && !hasCentered) {
      // Wait for simulation to settle (e.g., 400ms), then fit to screen
      const timer = setTimeout(() => {
        handleFitToScreen();
        setHasCentered(true);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [layoutNodes, hasCentered]);

  // Initialize the view to center the graph
  React.useEffect(() => {
    // Wait for nodes to be available, then center the graph
    if (layoutNodes.length > 0) {
      // Calculate the center of all nodes
      const centerX = layoutNodes.reduce((sum: number, node: any) => sum + node.x, 0) / layoutNodes.length;
      const centerY = layoutNodes.reduce((sum: number, node: any) => sum + node.y, 0) / layoutNodes.length;
      
      // Get viewport dimensions
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight - 80; // Account for header
      
      // Calculate pan offset to center the graph in the viewport
      // Use the current zoom level for proper centering
      const panX = (viewportWidth / 2) - (centerX * zoomLevel);
      const panY = (viewportHeight / 2) - (centerY * zoomLevel);
      
      setPanOffset({ x: panX, y: panY });
      console.log('Initial centering - center:', { centerX, centerY }, 'pan:', { x: panX, y: panY });
    } else {
      // Fallback centering if no nodes yet
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight - 80;
      setPanOffset({ x: viewportWidth / 2, y: viewportHeight / 2 });
    }
  }, [layoutNodes]); // Only run when nodes change, not on zoom changes

  // Fixed workspace size - no need to update on resize
  // React.useEffect(() => {
  //   // Workspace size is now fixed at 15000x15000
  // }, []);

  // Auto-clustering based on zoom level
  React.useEffect(() => {
    // Enable clustering when zoomed out (zoom level < 0.6)
    // This provides a better threshold for meaningful clustering
    const shouldCluster = debouncedZoomLevel < 0.6;
    setShowClusters(shouldCluster);
    
    if (shouldCluster) {
      console.log('Clustering enabled - zoom level:', debouncedZoomLevel);
    } else {
      console.log('Individual nodes view - zoom level:', debouncedZoomLevel);
    }
  }, [debouncedZoomLevel]);

  // Auto-dismiss temporary connections toast
  React.useEffect(() => {
    const hasTemporaryConnections = connections.some((conn: Connection) => conn.temporary);
    
    if (hasTemporaryConnections) {
      setShowTemporaryToast(true);
      
      // Auto-dismiss after 5 seconds
      const timer = setTimeout(() => {
        setShowTemporaryToast(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    } else {
      setShowTemporaryToast(false);
    }
  }, [connections]);

  // Group nodes by department for clustering
  /**
   * Creates smart node clusters by grouping nodes based on their department.
   * 
   * This function implements intelligent clustering that:
   * - Groups nodes by department for organizational clarity
   * - Calculates optimal cluster positions based on member node positions
   * - Provides visual representation of department relationships
   * - Scales cluster size based on the number of contained nodes
   * - Maintains color coding for department identification
   * 
   * Clustering is automatically enabled when zoom level is below 0.6x
   * to provide a high-level organizational view.
   * 
   * @returns Array of cluster nodes representing grouped departments
   */
  const getNodeClusters = (): Node[] => {
    const clusters = new Map<string, Node>();
    
    // Group all nodes by department for organizational clustering
    const departmentGroups = new Map<string, Node[]>();
    
    layoutNodes.forEach((node: any) => {
      const dept = node.department || 'Sin Departamento';
      if (!departmentGroups.has(dept)) {
        departmentGroups.set(dept, []);
      }
      departmentGroups.get(dept)!.push(node);
    });
    
    // Create clusters from department groups with intelligent positioning
    departmentGroups.forEach((nodes: Node[], department: string) => {
      if (nodes.length > 0) {
        // Calculate center position of all nodes in this department
        // This ensures the cluster represents the actual center of its members
        const centerX = nodes.reduce((sum: number, node: Node) => sum + (node.x || 0), 0) / nodes.length;
        const centerY = nodes.reduce((sum: number, node: Node) => sum + (node.y || 0), 0) / nodes.length;
        
        // Find department node or use first node for cluster properties
        // Department nodes provide better metadata for clustering
        const deptNode = nodes.find((n: Node) => n.type === 'department') || nodes[0];
        
        // Calculate dynamic cluster size based on number of nodes
        // Larger departments get bigger visual representation
        const clusterSize = Math.max(120, Math.min(200, 100 + nodes.length * 20));
        
        clusters.set(department, {
          id: `cluster-${department}`,
          title: department === 'Sin Departamento' ? 'Nodes without Department' : `${department}`,
          type: 'cluster',
          department: department,
          x: centerX,
          y: centerY,
          color: deptNode.color || getColorByDepartment(department, 'department'),
          nodeCount: nodes.length,
          nodes: nodes, // Store original nodes for detailed view
          clusterSize: clusterSize
        });
      }
    });
    
    return Array.from(clusters.values());
  };

   // Filter connections for cluster view
   /**
    * Filters connections to show only inter-cluster connections when clustering is active.
    * 
    * This function removes connections between nodes within the same cluster
    * to reduce visual clutter and focus on organizational relationships
    * between different departments.
    * 
    * When clustering is disabled, all connections are shown normally.
    * 
    * @returns Filtered array of connections appropriate for current view mode
    */
   const getFilteredConnections = (): Connection[] => {
     if (!showClusters) return connections;
     
     const clusters = getNodeClusters();
     const nodeToCluster = new Map<string, string>();
     
     // Map each node to its cluster for connection filtering
     clusters.forEach(cluster => {
       cluster.nodes!.forEach((node: Node) => {
         nodeToCluster.set(node.id, cluster.id);
       });
     });
     
     // Filter out connections within the same cluster
     // Keep only connections between different clusters
     return connections.filter((connection: Connection) => {
       const sourceId = typeof connection.source === 'string' ? connection.source : connection.source.id;
       const targetId = typeof connection.target === 'string' ? connection.target : connection.target.id;
       
       const sourceCluster = nodeToCluster.get(sourceId);
       const targetCluster = nodeToCluster.get(targetId);
       
       // Keep connections between different clusters
       return sourceCluster !== targetCluster;
     });
   };

  // Placeholder functions for FloatingButton props
  const handleShowConnectionInstruction = () => {
    setIsConnectionMode(true);
    setConnectionStep(1);
    setSelectedSourceNode(null);
    alert('Connection Mode: Please click on the first node (source node) to start creating a connection.');
  };

  // Handle double click on connection to make it permanent
  const handleConnectionDoubleClick = (connectionId: string) => {
    console.log('Double-clicking connection:', connectionId);
    
    setConnections((prev: Connection[]) => {
      const updated = prev.map((conn: Connection) => 
        conn.id === connectionId 
          ? { ...conn, temporary: false }
          : conn
      );
      console.log('Updated connections:', updated);
      return updated;
    });
    
    // Trigger haptic feedback for mobile devices
    triggerHapticFeedback('success');
    
    // Show success notification
    alert('Connection made permanent!');
  };

  // Handle double-tap on connection for mobile devices
  const handleConnectionDoubleTap = (connectionId: string) => {
    console.log('Double-tapping connection:', connectionId);
    
    setConnections((prev: Connection[]) => {
      const updated = prev.map((conn: Connection) => 
        conn.id === connectionId 
          ? { ...conn, temporary: false }
          : conn
      );
      console.log('Updated connections:', updated);
      return updated;
    });
    
    // Trigger haptic feedback for mobile devices
    triggerHapticFeedback('success');
    
    // Show success notification
    alert('Connection made permanent!');
  };
  



  // Enhanced zoom functionality with smooth centering
  /**
   * Handles mouse wheel zooming with smooth, centered behavior.
   * 
   * This function provides intuitive zooming that:
   * - Zooms toward the mouse cursor position
   * - Maintains smooth transitions
   * - Prevents zooming beyond reasonable bounds
   * - Keeps the graph centered and within view
   * 
   * @param e - Wheel event containing delta and mouse position
   */
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault(); // Prevent default browser scroll behavior
    
    // Calculate zoom factor based on wheel delta
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(3, zoomLevel * zoomFactor));
    
    if (Math.abs(newZoom - zoomLevel) < 0.01) return; // Prevent micro-adjustments
    
    // Get the mouse position relative to the workspace
    const workspaceRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - workspaceRect.left;
    const mouseY = e.clientY - workspaceRect.top;
    
    // Calculate the world coordinates at the mouse position before zoom
    const worldX = (mouseX - panOffset.x) / zoomLevel;
    const worldY = (mouseY - panOffset.y) / zoomLevel;
    
    // Calculate new pan offset to keep the same world point under the mouse
    const newPanX = mouseX - worldX * newZoom;
    const newPanY = mouseY - worldY * newZoom;
    
    // Apply the new zoom and pan with smooth transition
    setZoomLevel(newZoom);
    setPanOffset({ x: newPanX, y: newPanY });
  };

  /**
   * Handles zoom in action with viewport centering.
   * 
   * Zooms in toward the center of the current viewport,
   * maintaining the current view position.
   */
  const handleZoomIn = () => {
    const zoomFactor = 1.2;
    const newZoom = Math.min(3, zoomLevel * zoomFactor);
    
    if (Math.abs(newZoom - zoomLevel) < 0.01) return;
    
    // Zoom toward viewport center
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight - 80;
    const viewportCenterX = viewportWidth / 2;
    const viewportCenterY = viewportHeight / 2;
    
    // Calculate the world coordinates at viewport center before zoom
    const worldX = (viewportCenterX - panOffset.x) / zoomLevel;
    const worldY = (viewportCenterY - panOffset.y) / zoomLevel;
    
    // Calculate new pan offset to keep the same world point at viewport center
    const newPanX = viewportCenterX - worldX * newZoom;
    const newPanY = viewportCenterY - worldY * newZoom;
    
    setZoomLevel(newZoom);
    setPanOffset({ x: newPanX, y: newPanY });
  };

  /**
   * Handles zoom out action with viewport centering.
   * 
   * Zooms out from the center of the current viewport,
   * maintaining the current view position.
   */
  const handleZoomOut = () => {
    const zoomFactor = 0.833; // 1/1.2 for consistent zoom steps
    const newZoom = Math.max(0.1, zoomLevel * zoomFactor);
    
    if (Math.abs(newZoom - zoomLevel) < 0.01) return;
    
    // Zoom toward viewport center
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight - 80;
    const viewportCenterX = viewportWidth / 2;
    const viewportCenterY = viewportHeight / 2;
    
    // Calculate the world coordinates at viewport center before zoom
    const worldX = (viewportCenterX - panOffset.x) / zoomLevel;
    const worldY = (viewportCenterY - panOffset.y) / zoomLevel;
    
    // Calculate new pan offset to keep the same world point at viewport center
    const newPanX = viewportCenterX - worldX * newZoom;
    const newPanY = viewportCenterY - worldY * newZoom;
    
    setZoomLevel(newZoom);
    setPanOffset({ x: newPanX, y: newPanY });
  };

  /**
   * Resets the view to a centered, default zoom level.
   * 
   * Centers the graph in the viewport with zoom level 1,
   * providing a clean starting point for navigation.
   */
  const handleResetView = () => {
    // Reset to centered view with default zoom
    setZoomLevel(1);
    
    // Re-center the graph
    if (layoutNodes.length > 0) {
      const centerX = layoutNodes.reduce((sum: number, node: any) => sum + node.x, 0) / layoutNodes.length;
      const centerY = layoutNodes.reduce((sum: number, node: any) => sum + node.y, 0) / layoutNodes.length;
      
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight - 80;
      
      // Center the graph in the viewport with zoom level 1
      const panX = (viewportWidth / 2) - centerX;
      const panY = (viewportHeight / 2) - centerY;
      
      setPanOffset({ x: panX, y: panY });
    } else {
      // Fallback centering
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight - 80;
      setPanOffset({ x: viewportWidth / 2, y: viewportHeight / 2 });
    }
  };

  /**
   * Fits the entire graph to the screen with optimal zoom level.
   * 
   * Calculates the bounding box of all nodes and adjusts zoom/pan
   * to show the entire graph with comfortable padding.
   */
  const handleFitToScreen = () => {
    if (layoutNodes.length === 0) return;
    
    // Calculate bounding box of all nodes with padding
    const padding = 80; // Padding around the graph
    const nodeRadius = 60; // Approximate node size for padding
    
    const minX = Math.min(...layoutNodes.map((node: any) => node.x)) - nodeRadius;
    const maxX = Math.max(...layoutNodes.map((node: any) => node.x)) + nodeRadius;
    const minY = Math.min(...layoutNodes.map((node: any) => node.y)) - nodeRadius;
    const maxY = Math.max(...layoutNodes.map((node: any) => node.y)) + nodeRadius;
    
    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;
    
    // Get viewport dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight - 80;
    
    // Calculate zoom level to fit content with padding
    const scaleX = (viewportWidth - padding * 2) / contentWidth;
    const scaleY = (viewportHeight - padding * 2) / contentHeight;
    const newZoom = Math.min(scaleX, scaleY, 2); // Cap at max zoom of 2 for fit-to-screen
    
    // Calculate content center
    const contentCenterX = (minX + maxX) / 2;
    const contentCenterY = (minY + maxY) / 2;
    
    // Calculate viewport center
    const viewportCenterX = viewportWidth / 2;
    const viewportCenterY = viewportHeight / 2;
    
    // Calculate pan offset to center the content
    const newPanX = viewportCenterX - contentCenterX * newZoom;
    const newPanY = viewportCenterY - contentCenterY * newZoom;
    
    // Apply the new zoom and pan
    setZoomLevel(newZoom);
    setPanOffset({ x: newPanX, y: newPanY });
  };

  const handleToggleDeleteMode = () => {
    setIsDeleteMode((prev: boolean) => !prev);
    console.log('Toggle delete mode:', !isDeleteMode);
  };

  const handleCreateNode = (nodeData: any) => {
    const newNode = {
      ...nodeData,
      // Let force layout handle initial positioning
    };
    setNodes((prev: Node[]) => [...prev, newNode]);
    console.log('Create node:', newNode);
    
    // Trigger haptic feedback for mobile devices
    triggerHapticFeedback('nodeCreate');
   };

  const handleMouseDown = (e: React.MouseEvent, node: Node) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Handle connection mode
    if (isConnectionMode) {
      if (connectionStep === 1) {
        // Select source node
        setSelectedSourceNode(node);
        setConnectionStep(2);
        alert(`Source node selected: ${node.title}. Now click on the target node to create the connection.`);
        return;
      } else if (connectionStep === 2) {
        // Select target node and create connection
        if (selectedSourceNode && node.id !== selectedSourceNode.id) {
          const connectionExists = connections.some((conn: Connection) => 
            (conn.source === selectedSourceNode.id && conn.target === node.id) ||
            (conn.source === node.id && conn.target === selectedSourceNode.id)
          );
          
          if (!connectionExists) {
            setConnections((prev: Connection[]) => [...prev, {
              source: selectedSourceNode.id,
              target: node.id,
              id: `${selectedSourceNode.id}-${node.id}`,
              temporary: true
            }]);
            alert(`Connection created between ${selectedSourceNode.title} and ${node.title}!`);
            
            // Trigger haptic feedback for mobile devices
            triggerHapticFeedback('connection');
          } else {
            alert('Connection already exists between these nodes.');
          }
        } else {
          alert('Please select a different node as the target.');
        }
        
        // Reset connection mode
        setIsConnectionMode(false);
        setConnectionStep(0);
        setSelectedSourceNode(null);
        return;
      }
    }
    
    // Handle delete mode
    if (isDeleteMode) {
      setNodes((prev: Node[]) => prev.filter((n: Node) => n.id !== node.id));
      setConnections((prev: Connection[]) => prev.filter((conn: Connection) => 
        conn.source !== node.id && conn.target !== node.id
      ));
      return;
    }
    
    // Normal drag behavior - start dragging the node
    setDraggedNode(node);
    
    // Calculate drag offset in world coordinates
    const workspaceRect = e.currentTarget.closest('.workspace')?.getBoundingClientRect();
    if (!workspaceRect) return;
    
    const mouseX = e.clientX - workspaceRect.left;
    const mouseY = e.clientY - workspaceRect.top;
    
    // Convert screen coordinates to world coordinates
    const worldX = (mouseX - panOffset.x) / zoomLevel;
    const worldY = (mouseY - panOffset.y) / zoomLevel;
    
    setDragOffset({
      x: worldX - node.x,
      y: worldY - node.y
    });
    
    // Fix node position in simulation during drag
    if (simulation) {
      const simNode = simulation.nodes().find((n: any) => n.id === node.id);
      if (simNode) {
        simNode.fx = node.x;
        simNode.fy = node.y;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggedNode) {
      // Handle node dragging
      const workspaceRect = e.currentTarget.getBoundingClientRect();
      const mouseX = e.clientX - workspaceRect.left;
      const mouseY = e.clientY - workspaceRect.top;
      
      // Convert screen coordinates to world coordinates
      const worldX = (mouseX - panOffset.x) / zoomLevel;
      const worldY = (mouseY - panOffset.y) / zoomLevel;
      
      // Calculate new node position
      const newX = worldX - dragOffset.x;
      const newY = worldY - dragOffset.y;
      
      // Update both the nodes state and the simulation
      setNodes((prev: Node[]) => prev.map((node: Node) => 
        node.id === draggedNode.id 
          ? { ...node, x: newX, y: newY }
          : node
      ));
      
      // Update the simulation node positions during drag
      if (simulation) {
        const simNode = simulation.nodes().find((n: any) => n.id === draggedNode.id);
        if (simNode) {
          simNode.fx = newX; // Fix position during drag
          simNode.fy = newY;
          simNode.x = newX; // Update current position
          simNode.y = newY;
        }
      }
    } else if (isPanning) {
      // Handle viewport panning
      const deltaX = e.clientX - panStart.x;
      const deltaY = e.clientY - panStart.y;
      
      setPanOffset((prev: { x: number; y: number }) => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
      setPanStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    // Handle end of node dragging
    if (draggedNode && simulation) {
      const simNode = simulation.nodes().find((n: any) => n.id === draggedNode.id);
      if (simNode) {
        // Check for collision with other nodes to create connections
        const draggedNodeX = simNode.x;
        const draggedNodeY = simNode.y;
        
        console.log('Drag ended - checking collision for:', draggedNode.id, 'at position:', draggedNodeX, draggedNodeY);
        
        // Check against all nodes in the state
        const targetNode = nodes.find((node: Node) => {
          if (node.id === draggedNode.id) return false;
          
          const nodeX = node.x;
          const nodeY = node.y;
          
          const distance = Math.sqrt(
            Math.pow(draggedNodeX - nodeX, 2) + Math.pow(draggedNodeY - nodeY, 2)
          );
          console.log(`Distance from ${draggedNode.id} to ${node.id}:`, distance);
          return distance < 150; // Connection threshold distance
        });
        
        console.log('Target node found:', targetNode ? targetNode.id : 'none');
        
        // Create connection if dropped on another node
        if (targetNode) {
          const connectionExists = connections.some((conn: Connection) => 
            (conn.source === draggedNode.id && conn.target === targetNode.id) ||
            (conn.source === targetNode.id && conn.target === draggedNode.id)
          );
          
          if (!connectionExists) {
            const newConnection = {
              source: draggedNode.id,
              target: targetNode.id,
              id: `${draggedNode.id}-${targetNode.id}`,
              temporary: true
            };
            console.log('Adding new connection:', newConnection);
            setConnections((prev: Connection[]) => {
              const updated = [...prev, newConnection];
              console.log('Updated connections array:', updated);
              return updated;
            });
            console.log(`CONNECTION CREATED: ${draggedNode.title || draggedNode.id} <-> ${targetNode.title || targetNode.id}`);
            alert(`Connection successfully created between ${draggedNode.title || draggedNode.id} and ${targetNode.title || targetNode.id}!`);
            
            // Trigger haptic feedback for mobile devices
            triggerHapticFeedback('success');
          }
        }
        
        // Update the nodes state with the final dragged position
        setNodes((prev: Node[]) => prev.map((node: Node) => 
          node.id === draggedNode.id 
            ? { ...node, x: simNode.x, y: simNode.y }
            : node
        ));
        
        // Release fixed position in simulation
        simNode.fx = null;
        simNode.fy = null;
      }
    }
    
    // Reset drag state
    setDraggedNode(null);
    setDragOffset({ x: 0, y: 0 });
    setIsPanning(false);
    setPanStart({ x: 0, y: 0 });
  };

  // Workspace panning handlers
  const handleWorkspaceMouseDown = (e: React.MouseEvent) => {
    // Only start panning if clicking on the workspace background (not on nodes)
    if (e.target === e.currentTarget) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
    }
  };

  // Touch event handlers for mobile zoom and pan
  /**
   * Calculates the distance between two touch points for pinch-to-zoom gestures.
   * 
   * This function is essential for implementing pinch-to-zoom functionality
   * on mobile devices, allowing users to zoom in and out of the organization chart
   * using two-finger gestures.
   * 
   * @param touches - TouchList containing the current touch points
   * @returns Distance between the first two touch points in pixels
   */
  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const touch1 = touches[0];
    const touch2 = touches[1];
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) +
      Math.pow(touch2.clientY - touch1.clientY, 2)
    );
  };

  // Double-tap detection for mobile devices
  const [lastTapTime, setLastTapTime] = React.useState<number>(0);
  const [lastTappedElement, setLastTappedElement] = React.useState<string | null>(null);
  const DOUBLE_TAP_DELAY = 300; // milliseconds

  /**
   * Handles double-tap detection for mobile devices.
   * 
   * This function tracks touch events to detect double-taps
   * and triggers appropriate actions like permanentizing connections.
   * 
   * @param elementId - ID of the tapped element
   * @param callback - Function to call on double-tap
   */
  const handleDoubleTap = (elementId: string, callback: () => void) => {
    const currentTime = new Date().getTime();
    const timeDiff = currentTime - lastTapTime;
    
    if (lastTappedElement === elementId && timeDiff < DOUBLE_TAP_DELAY) {
      // Double-tap detected
      callback();
      setLastTapTime(0);
      setLastTappedElement(null);
    } else {
      // First tap
      setLastTapTime(currentTime);
      setLastTappedElement(elementId);
    }
  };

  /**
   * Handles the start of touch interactions for mobile devices.
   * 
   * This function manages both single-touch panning and two-finger pinch-to-zoom
   * gestures, providing intuitive navigation on mobile devices.
   * 
   * Features:
   * - Two-finger pinch-to-zoom with center point calculation
   * - Single-touch panning for workspace navigation
   * - Prevents default browser zoom behavior
   * - Optimized for thumb-friendly interaction
   * 
   * @param e - Touch event containing touch point information
   */
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Two-finger pinch-to-zoom gesture
      e.preventDefault(); // Prevent default browser zoom
      const distance = getTouchDistance(e.touches);
      setLastTouchDistance(distance);
      setIsPanning(false); // Stop panning when starting zoom
      
      // Store initial pinch center for smooth zoom experience
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const workspaceRect = e.currentTarget.getBoundingClientRect();
      const centerX = (touch1.clientX + touch2.clientX) / 2 - workspaceRect.left;
      const centerY = (touch1.clientY + touch2.clientY) / 2 - workspaceRect.top;
      setPinchCenter({ x: centerX, y: centerY });
    } else if (e.touches.length === 1 && !draggedNode) {
      // Single-touch panning (only when not dragging a node)
      const touch = e.touches[0];
      setIsPanning(true);
      setPanStart({ x: touch.clientX, y: touch.clientY });
    }
  };

  /**
   * Handles touch movement for continuous gesture tracking.
   * 
   * This function provides real-time feedback for pinch-to-zoom and panning
   * gestures, ensuring smooth and responsive interaction on mobile devices.
   * 
   * Features:
   * - Real-time zoom level calculation based on pinch distance
   * - Smooth panning with touch tracking
   * - Node dragging support for single-touch interactions
   * - Zoom-to-center functionality for intuitive navigation
   * 
   * @param e - Touch event containing current touch positions
   */
  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && lastTouchDistance !== null && pinchCenter) {
      // Handle two-finger pinch-to-zoom with improved smoothness
      e.preventDefault(); // Prevent default browser zoom
      const distance = getTouchDistance(e.touches);
      
      // Calculate zoom factor with smoothing
      const scale = distance / lastTouchDistance;
      const zoomFactor = Math.max(0.8, Math.min(1.2, scale)); // Limit zoom factor for stability
      const newZoom = Math.max(0.1, Math.min(3, zoomLevel * zoomFactor));
      
      // Only update if zoom change is significant
      if (Math.abs(newZoom - zoomLevel) < 0.01) return;
      
      // Zoom to pinch center for intuitive experience
      const workspaceRect = e.currentTarget.getBoundingClientRect();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const centerX = (touch1.clientX + touch2.clientX) / 2 - workspaceRect.left;
      const centerY = (touch1.clientY + touch2.clientY) / 2 - workspaceRect.top;
      
      // Calculate the world coordinates at the pinch center
      const worldX = (centerX - panOffset.x) / zoomLevel;
      const worldY = (centerY - panOffset.y) / zoomLevel;
      
      // Calculate new pan offset to keep the same world point at pinch center
      const newPanX = centerX - worldX * newZoom;
      const newPanY = centerY - worldY * newZoom;
      
      setZoomLevel(newZoom);
      setPanOffset({ x: newPanX, y: newPanY });
      setLastTouchDistance(distance);
    } else if (e.touches.length === 1 && draggedNode) {
      // Handle single touch drag for nodes
      const touch = e.touches[0];
      const workspaceRect = e.currentTarget.getBoundingClientRect();
      const newX = (touch.clientX - workspaceRect.left - panOffset.x) / zoomLevel - dragOffset.x;
      const newY = (touch.clientY - workspaceRect.top - panOffset.y) / zoomLevel - dragOffset.y;
      
      // Allow nodes to move freely in infinite workspace
      const boundedX = newX;
      const boundedY = newY;
      
      setNodes((prev: Node[]) => prev.map((node: Node) => 
        node.id === draggedNode.id 
          ? { ...node, x: boundedX, y: boundedY }
          : node
      ));
    } else if (e.touches.length === 1 && isPanning) {
      // Handle workspace panning with single touch
      const touch = e.touches[0];
      const deltaX = touch.clientX - panStart.x;
      const deltaY = touch.clientY - panStart.y;
      
      setPanOffset((prev: { x: number; y: number }) => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
      setPanStart({ x: touch.clientX, y: touch.clientY });
    }
  };

  /**
   * Handles the end of touch interactions and cleanup.
   * 
   * This function ensures proper cleanup of touch states and handles
   * the final positioning of dragged nodes when touch interactions end.
   * 
   * Features:
   * - Resets touch distance tracking for pinch gestures
   * - Finalizes node positions after dragging
   * - Releases simulation constraints for smooth physics
   * - Cleans up panning states
   * - Handles touch-drag link creation with collision detection
   * 
   * @param e - Touch event indicating the end of touch interaction
   */
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      // Reset pinch gesture tracking
      setLastTouchDistance(null);
      setPinchCenter(null);
    }
    if (e.touches.length === 0) {
      // Handle touch-drag link creation with collision detection
      if (draggedNode && simulation) {
        const simNode = simulation.nodes().find((n: any) => n.id === draggedNode.id);
        if (simNode) {
          // Check for collision with other nodes to create connections
          const draggedNodeX = simNode.x;
          const draggedNodeY = simNode.y;
          
          console.log('Touch drag ended - checking collision for:', draggedNode.id, 'at position:', draggedNodeX, draggedNodeY);
          
          // Check against all nodes in the state
          const targetNode = nodes.find((node: Node) => {
            if (node.id === draggedNode.id) return false;
            
            const nodeX = node.x;
            const nodeY = node.y;
            
            const distance = Math.sqrt(
              Math.pow(draggedNodeX - nodeX, 2) + Math.pow(draggedNodeY - nodeY, 2)
            );
            console.log(`Distance from ${draggedNode.id} to ${node.id}:`, distance);
            return distance < 150; // Connection threshold distance
          });
          
          console.log('Target node found:', targetNode ? targetNode.id : 'none');
          
          // Create connection if dropped on another node
          if (targetNode) {
            const connectionExists = connections.some((conn: Connection) => 
              (conn.source === draggedNode.id && conn.target === targetNode.id) ||
              (conn.source === targetNode.id && conn.target === draggedNode.id)
            );
            
            if (!connectionExists) {
              const newConnection = {
                source: draggedNode.id,
                target: targetNode.id,
                id: `${draggedNode.id}-${targetNode.id}`,
                temporary: true
              };
              console.log('Adding new connection from touch drag:', newConnection);
              setConnections((prev: Connection[]) => {
                const updated = [...prev, newConnection];
                console.log('Updated connections array:', updated);
                return updated;
              });
              console.log(`CONNECTION CREATED: ${draggedNode.title || draggedNode.id} <-> ${targetNode.title || targetNode.id}`);
              alert(`Connection successfully created between ${draggedNode.title || draggedNode.id} and ${targetNode.title || targetNode.id}!`);
              
              // Trigger haptic feedback for mobile devices
              triggerHapticFeedback('success');
            }
          }
          
          // Update the nodes state with the final dragged position
          setNodes((prev: Node[]) => prev.map((node: Node) => 
            node.id === draggedNode.id 
              ? { ...node, x: simNode.x, y: simNode.y }
              : node
          ));
          
          // Release fixed position in simulation for natural physics
          simNode.fx = null;
          simNode.fy = null;
        }
      }
      
      // Reset all drag and pan states
      setDraggedNode(null);
      setDragOffset({ x: 0, y: 0 });
      setIsPanning(false);
      setPanStart({ x: 0, y: 0 });
    }
  };

  // Touch handlers for individual nodes
  /**
   * Handles touch start events for individual nodes on mobile devices.
   * 
   * This function enables direct manipulation of nodes through touch,
   * providing an intuitive way to drag and interact with organizational
   * elements on mobile devices.
   * 
   * Features:
   * - Single-touch node dragging
   * - Proper coordinate conversion for touch events
   * - Simulation position fixing during drag
   * - Thumb-optimized interaction areas
   * 
   * @param e - Touch event for the node
   * @param node - The node being touched
   */
  const handleNodeTouchStart = (e: React.TouchEvent, node: Node) => {
    if (e.touches.length === 1) {
      e.stopPropagation();
      const touch = e.touches[0];
      const workspaceRect = e.currentTarget.closest('.workspace')?.getBoundingClientRect();
      if (!workspaceRect) return;
      
      setDraggedNode(node);
      setDragOffset({
        x: (touch.clientX - workspaceRect.left - panOffset.x) / zoomLevel - node.x,
        y: (touch.clientY - workspaceRect.top - panOffset.y) / zoomLevel - node.y
      });
      
      // Fix node position in simulation during drag for smooth interaction
      if (simulation) {
        const simNode = simulation.nodes().find((n: any) => n.id === node.id);
        if (simNode) {
          simNode.fx = node.x;
          simNode.fy = node.y;
        }
      }
    }
  };

  // Handle keyboard events for canceling connection mode and delete mode
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isConnectionMode) {
          setIsConnectionMode(false);
          setConnectionStep(0);
          setSelectedSourceNode(null);
          alert('Connection mode canceled.');
        } else if (isDeleteMode) {
          setIsDeleteMode(false);
          alert('Delete mode canceled.');
        }
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isConnectionMode, isDeleteMode]);

  // Calculate edge bundles for connection bundling
  /**
   * Calculates edge bundles to group similar connections together for better visual clarity.
   * This function analyzes all connections and groups them based on:
   * - Proximity of their midpoints
   * - Department association
   * - Direction of the connection
   * 
   * Bundling helps reduce visual clutter when there are many connections between nodes.
   * 
   * @param connections - Array of all connections in the graph
   * @param nodes - Array of all nodes in the graph
   * @returns Map of bundle keys to bundle information
   */
  const calculateEdgeBundles = (connections: Connection[], nodes: Node[]): BundleMap => {
    const bundles: BundleMap = new Map();
    const bundleThreshold = 50; // Distance threshold for bundling connections
    
    connections.forEach((connection, index) => {
      const sourceNode = nodes.find((n: Node) => n.id === (typeof connection.source === 'string' ? connection.source : connection.source.id));
      const targetNode = nodes.find((n: Node) => n.id === (typeof connection.target === 'string' ? connection.target : connection.target.id));
      
      if (!sourceNode || !targetNode) return;
      
      // Calculate midpoint of the connection
      const midX = (sourceNode.x + targetNode.x) / 2;
      const midY = (sourceNode.y + targetNode.y) / 2;
      
      // Find existing bundle within threshold distance
      let foundBundle: EdgeBundle | undefined = undefined;
      
      Array.from(bundles.entries()).forEach(([key, bundle]) => {
        const distance = Math.sqrt(
          Math.pow(bundle.controlPoint.x - midX, 2) + 
          Math.pow(bundle.controlPoint.y - midY, 2)
        );
        
        // Group connections if they're close, from same department, and in same direction
        if (distance < bundleThreshold && 
            bundle.department === connection.department &&
            bundle.direction === getConnectionDirection(sourceNode, targetNode)) {
          foundBundle = bundle;
        }
      });
      
      if (foundBundle) {
        // Add connection to existing bundle
        foundBundle.connections.push({ ...connection, index });
        
        // Update control point to average position of all connections in bundle
        const totalConnections = foundBundle.connections.length;
        foundBundle.controlPoint.x = (foundBundle.controlPoint.x * (totalConnections - 1) + midX) / totalConnections;
        foundBundle.controlPoint.y = (foundBundle.controlPoint.y * (totalConnections - 1) + midY) / totalConnections;
      } else {
        // Create new bundle for this connection
        const bundleKey = `bundle_${bundles.size}`;
        bundles.set(bundleKey, {
          controlPoint: { x: midX, y: midY },
          connections: [{ ...connection, index }],
          department: connection.department,
          direction: getConnectionDirection(sourceNode, targetNode)
        });
      }
    });
    
    return bundles;
  };
  
  // Helper function to determine connection direction
  const getConnectionDirection = (source: Node, target: Node) => {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const angle = Math.atan2(dy, dx);
    return Math.round(angle / (Math.PI / 4)); // Quantize to 8 directions
  };
  
  // Create bundled path with enhanced control points
  const createBundledPath = (source: { x: number; y: number }, target: { x: number; y: number }, bundleInfo?: {
    controlPoint: { x: number; y: number };
    bundleSize: number;
    department?: string;
  }) => {
    // Add null checks for source and target
    if (!source || !target || typeof source.x === 'undefined' || typeof source.y === 'undefined' || 
        typeof target.x === 'undefined' || typeof target.y === 'undefined') {
      console.warn('Invalid source or target node for path creation:', { source, target });
      return '';
    }
    
    if (!bundleInfo) {
      // Fallback to simple bezier path
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const curvature = Math.min(distance * 0.3, 100);
      
      const cp1x = source.x + dx * 0.3;
      const cp1y = source.y - curvature;
      const cp2x = target.x - dx * 0.3;
      const cp2y = target.y - curvature;
      
      return `M ${source.x} ${source.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${target.x} ${target.y}`;
    }
    
    // Use bundle control point for smoother bundling
    const { controlPoint } = bundleInfo;
    const bundleStrength = 0.6; // How much to pull towards bundle center
    
    // Calculate intermediate control points
    const cp1x = source.x + (controlPoint.x - source.x) * bundleStrength;
    const cp1y = source.y + (controlPoint.y - source.y) * bundleStrength;
    const cp2x = target.x + (controlPoint.x - target.x) * bundleStrength;
    const cp2y = target.y + (controlPoint.y - target.y) * bundleStrength;
    
    return `M ${source.x} ${source.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${target.x} ${target.y}`;
  };

  return (
    <div className="App" style={fontStyle}>
      <Header />
      
      {/* Connection Mode Status Indicator */}
      {isConnectionMode && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-blue-600 text-white px-4 py-3 rounded-lg shadow-lg border border-blue-500 max-w-xs sm:max-w-md mx-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-300 rounded-full animate-pulse flex-shrink-0"></div>
            <div className="flex-1 min-w-0">
              <span className="font-medium text-sm">
                {connectionStep === 1 ? 'Select source node' : 
                 connectionStep === 2 ? `Source: ${selectedSourceNode?.title} - Select target node` : 
                 'Connection Mode'}
              </span>
              <div className="text-blue-200 text-xs mt-1">(Press ESC to cancel)</div>
            </div>
          </div>
        </div>
      )}

      {/* Temporary Connections Toast */}
      {showTemporaryToast && connections.some((conn: Connection) => conn.temporary) && (
        <div className="fixed top-28 left-1/2 transform -translate-x-1/2 z-50 bg-yellow-600 text-white px-4 py-3 rounded-lg shadow-lg border border-yellow-500 max-w-xs sm:max-w-sm mx-4">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-yellow-300 rounded-full animate-pulse flex-shrink-0"></div>
            <div className="flex-1 min-w-0">
              <span className="text-sm font-medium">
                {connections.filter((conn: Connection) => conn.temporary).length} temporary connection(s)
              </span>
              <div className="text-xs text-yellow-200 mt-1">
                Double-click to make permanent
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Mode Status Indicator */}
      {isDeleteMode && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg border border-red-500 max-w-xs sm:max-w-md mx-4">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <div className="w-3 h-3 bg-red-300 rounded-full animate-pulse"></div>
              <span className="font-medium text-sm">Delete Mode Active</span>
            </div>
            <div className="text-red-200 text-xs mb-3">Click on any node to delete it</div>
            <button
              onClick={() => setIsDeleteMode(false)}
              className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-300"
              title="Cancel delete mode"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Clustering Mode Status Indicator */}
      {showClusters && (
        <div className="fixed top-36 left-1/2 transform -translate-x-1/2 z-50 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg border border-green-500 max-w-xs sm:max-w-md mx-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-300 rounded-full animate-pulse flex-shrink-0"></div>
            <div className="flex-1 min-w-0">
              <span className="font-medium text-sm">Clustering Mode Active</span>
              <div className="text-green-200 text-xs mt-1">
                ({getNodeClusters().length} clusters • Zoom in to see individual nodes)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Level Indicator - Always visible for better UX */}
      <div className="fixed top-4 right-4 z-50 bg-gray-800 bg-opacity-95 text-white px-3 py-2 rounded-lg shadow-lg border border-gray-600">
        <div className="text-center">
          <div className="text-xs font-semibold text-gray-300">Zoom</div>
          <div className="text-base font-mono">{(zoomLevel * 100).toFixed(0)}%</div>
          <div className="text-xs text-gray-400 mt-1">
            {zoomLevel < 0.6 ? 'Clustered' : 'Individual'}
          </div>
        </div>
      </div>
      
      <main className="relative bg-gray-900" style={{ height: '100vh', paddingTop: '80px' }}>
        <div 
          className="workspace relative w-full h-full bg-gray-900 overflow-hidden"
          onMouseDown={handleWorkspaceMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{ 
            touchAction: 'none',
            transition: 'transform 0.1s ease-out'
          }}
        >
          {/* SVG for connections - simplified positioning */}
          <svg 
            className="absolute"
            style={{ 
              zIndex: 1,
              width: '100%',
              height: '100%',
              top: 0,
              left: 0,
              pointerEvents: 'auto',
              transition: 'transform 0.3s ease-out'
            }}
          >
            {(() => {
              // Calculate edge bundles for all connections
              const filteredConnections = getFilteredConnections();
              const currentNodes = showClusters ? getNodeClusters() : layoutNodes;
              const edgeBundles = calculateEdgeBundles(filteredConnections, currentNodes);
              
              // Create a map of connection index to bundle info
              const connectionToBundleMap = new Map();
              edgeBundles.forEach((bundle, bundleKey) => {
                bundle.connections.forEach(conn => {
                  connectionToBundleMap.set(conn.index, {
                    controlPoint: bundle.controlPoint,
                    bundleSize: bundle.connections.length,
                    department: bundle.department
                  });
                });
              });
              
              return filteredConnections.map((connection, index) => {
                console.log(`Rendering connection ${index}:`, connection);
                // Ensure we have valid connection data
                if (!connection.source || !connection.target) {
                  console.warn('Invalid connection data:', connection);
                  return null;
                }
                
                // Handle both string IDs and D3 mutated objects
                const sourceId = typeof connection.source === 'string' ? connection.source : connection.source.id;
                const targetId = typeof connection.target === 'string' ? connection.target : connection.target.id;
                
                const sourceNode = currentNodes.find((node: Node) => node.id === sourceId);
                const targetNode = currentNodes.find((node: Node) => node.id === targetId);
                
                // If in cluster mode and node not found, try to find the cluster containing the node
                let finalSourceNode = sourceNode;
                let finalTargetNode = targetNode;
                
                if (showClusters && (!sourceNode || !targetNode)) {
                  const clusters = getNodeClusters();
                  
                  if (!sourceNode) {
                    finalSourceNode = clusters.find((cluster: Node) => 
                      cluster.nodes?.some((node: Node) => node.id === sourceId)
                    );
                  }
                  
                  if (!targetNode) {
                    finalTargetNode = clusters.find((cluster: Node) => 
                      cluster.nodes?.some((node: Node) => node.id === targetId)
                    );
                  }
                }
                
                if (!finalSourceNode || !finalTargetNode) {
                   console.log('Missing node for connection:', connection, 'Available nodes:', currentNodes.map((n: Node) => n.id), 'sourceNode:', finalSourceNode, 'targetNode:', finalTargetNode);
                   return null;
                 }
                 
                 // Debug coordinates
                 if (isNaN(finalSourceNode.x) || isNaN(finalSourceNode.y) || isNaN(finalTargetNode.x) || isNaN(finalTargetNode.y)) {
                   console.log('Invalid coordinates:', {
                     source: { id: finalSourceNode.id, x: finalSourceNode.x, y: finalSourceNode.y },
                     target: { id: finalTargetNode.id, x: finalTargetNode.x, y: finalTargetNode.y }
                   });
                   return null;
                 }
                 
                 // Apply zoom and pan transformations to coordinates
                 const sourceX = (finalSourceNode.x * zoomLevel) + panOffset.x;
                 const sourceY = (finalSourceNode.y * zoomLevel) + panOffset.y;
                 const targetX = (finalTargetNode.x * zoomLevel) + panOffset.x;
                 const targetY = (finalTargetNode.y * zoomLevel) + panOffset.y;
                 
                 // Get bundle information for this connection
                 const bundleInfo = connectionToBundleMap.get(index);
                 
                 // Use bundled path if available, otherwise use simple bezier
                 const pathData = createBundledPath(
                   { x: sourceX, y: sourceY }, 
                   { x: targetX, y: targetY }, 
                   bundleInfo
                );
             
                 // Determine connection styling based on bundling
                 const isBundled = bundleInfo && bundleInfo.bundleSize > 1;
                 // Use a distinct color for bundles
                 const bundleColor = '#7C3AED'; // Vivid purple for bundles
                 const baseColor = finalSourceNode.department ? 
                   getColorByDepartment(finalSourceNode.department, finalSourceNode.type) : 
                   (finalSourceNode.type === 'cluster' ? '#3b82f6' : '#6b7280');
                 // Adjust color for bundled connections
                 const connectionColor = isBundled ? bundleColor : baseColor;
                 // Adjust stroke width and opacity
                 const strokeWidth = isBundled
                   ? Math.min(12 + bundleInfo.bundleSize * 2, 24) // Thicker for larger bundles
                   : 6;
                 const opacity = isBundled ? 0.92 : 0.45;
                 // Enhanced glow for bundles
                 const filter = isBundled
                   ? `drop-shadow(0 0 18px ${bundleColor}99) drop-shadow(0 0 8px ${bundleColor}66)`
                   : `drop-shadow(0 0 6px ${baseColor}33)`;
                 
                 // Calculate arrow direction
                 const dx = targetX - sourceX;
                 const dy = targetY - sourceY;
                 const angle = Math.atan2(dy, dx);
                 const arrowLength = 12;
                 const arrowWidth = 8;
                 
                 // Arrow points
                 const arrowX1 = targetX - arrowLength * Math.cos(angle - Math.PI / 6);
                 const arrowY1 = targetY - arrowLength * Math.sin(angle - Math.PI / 6);
                 const arrowX2 = targetX - arrowLength * Math.cos(angle + Math.PI / 6);
                 const arrowY2 = targetY - arrowLength * Math.sin(angle + Math.PI / 6);
                 
                 return (
                   <g key={connection.id || index}>
                     {/* Connection path */}
                     <path
                       d={pathData}
                       stroke={connectionColor}
                       strokeWidth={strokeWidth}
                       fill="none"
                       opacity={connection.temporary ? 0.35 : opacity}
                       strokeDasharray={isBundled ? 'none' : (connection.temporary ? '10,5' : 'none')}
                       style={{
                         filter,
                         transition: 'stroke 0.2s ease, opacity 0.2s ease, stroke-width 0.2s ease',
                         cursor: connection.temporary ? 'pointer' : 'default',
                         pointerEvents: 'auto',
                         mixBlendMode: isBundled ? 'screen' : 'normal',
                       }}
                       onDoubleClick={() => connection.temporary && handleConnectionDoubleClick(connection.id)}
                       onTouchStart={(e: React.TouchEvent) => {
                         if (connection.temporary) {
                           handleDoubleTap(connection.id, () => handleConnectionDoubleTap(connection.id));
                         }
                       }}
                     />
                 
                 {/* Source connection point */}
                 <circle
                   cx={sourceX}
                   cy={sourceY}
                   r="4"
                   fill={connectionColor}
                   opacity="0.8"
                   stroke="white"
                   strokeWidth="2"
                 />
                 
                 {/* Target connection point */}
                 <circle
                   cx={targetX}
                   cy={targetY}
                   r="4"
                   fill={connectionColor}
                   opacity="0.8"
                   stroke="white"
                   strokeWidth="2"
                 />
                 
                 {/* Arrowhead */}
                 <polygon
                   points={`${targetX},${targetY} ${arrowX1},${arrowY1} ${arrowX2},${arrowY2}`}
                   fill={connectionColor}
                   opacity="0.9"
                   stroke="white"
                   strokeWidth="1"
                 />
               </g>
             );
            });
          })()}
        </svg>
        
        {/* Nodes with simplified positioning */}
        {(showClusters ? getNodeClusters() : layoutNodes).map((node: Node, index: number) => {
          // Check if this node is close to the dragged node for visual feedback
          let isNearDraggedNode = false;
          if (draggedNode && draggedNode.id !== node.id && simulation) {
            const draggedSimNode = simulation.nodes().find((n: any) => n.id === draggedNode.id);
            if (draggedSimNode) {
              const distance = Math.sqrt(
                Math.pow(draggedSimNode.x - node.x, 2) + Math.pow(draggedSimNode.y - node.y, 2)
              );
              isNearDraggedNode = distance < 60;
            }
          }
          
          // Check if this node is the selected source node
          const isSelectedSource = selectedSourceNode?.id === node.id;
          
          // Apply zoom and pan transformations to node position
          const nodeX = (node.x * zoomLevel) + panOffset.x;
          const nodeY = (node.y * zoomLevel) + panOffset.y;
          
          return (
          <div
            key={node.id || index}
            className={`absolute transition-all duration-200 select-none ${
              draggedNode?.id === node.id ? 'cursor-grabbing z-30' : 
              isSelectedSource ? 'cursor-pointer hover:scale-110 z-20 ring-4 ring-green-400 ring-opacity-70' :
              isConnectionMode ? 'cursor-pointer hover:scale-110 z-20 ring-2 ring-blue-300 ring-opacity-50' :
              isNearDraggedNode ? 'cursor-grab hover:scale-110 z-20 ring-4 ring-blue-400 ring-opacity-50' :
              'cursor-grab hover:scale-110 z-20'
            }`}
            style={{
              left: `${nodeX}px`,
              top: `${nodeY}px`,
              transform: 'translate(-50%, -50%)',
              touchAction: 'none',
              transition: 'all 0.15s ease-out, transform 0.1s ease-out'
            }}
            onMouseDown={(e: React.MouseEvent) => handleMouseDown(e, node)}
            onTouchStart={(e: React.TouchEvent) => handleNodeTouchStart(e, node)}
          >
            {node.type === 'person' ? (
              <div className="bg-gray-800 border border-gray-600 rounded-lg shadow-xl p-4 min-w-[180px] max-w-[200px]">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-sm">
                    <FaUser />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold text-sm truncate">
                      {node.title}
                    </div>
                    <div className="text-gray-400 text-xs truncate">
                      {node.department || 'Employee'}
                    </div>
                    <div className="text-gray-500 text-xs truncate">
                      {node.role || 'Position'}
                    </div>
                  </div>
                </div>
                {node.status && (
                  <div className="mt-2 flex items-center">
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      node.status === 'active' ? 'bg-green-400' : 
                      node.status === 'away' ? 'bg-yellow-400' : 'bg-gray-400'
                    }`}></div>
                    <span className="text-xs text-gray-400 capitalize">{node.status}</span>
                  </div>
                )}
              </div>
            ) : node.type === 'cluster' ? (
              <div 
                className="bg-gray-800 border-2 border-blue-500 rounded-xl shadow-2xl overflow-hidden"
                style={{ 
                  minWidth: `${node.clusterSize || 200}px`,
                  maxWidth: `${node.clusterSize || 200}px`,
                  background: `linear-gradient(135deg, ${node.color}22, ${node.color}11)`
                }}
              >
                {/* Cluster Header */}
                <div 
                  className="px-4 py-3 border-b border-blue-500"
                  style={{ backgroundColor: `${node.color}33` }}
                >
                  <div className="text-white font-bold text-sm text-center">
                    {node.title}
                  </div>
                  <div className="text-blue-200 text-xs text-center mt-1">
                    {node.nodeCount} {node.nodeCount === 1 ? 'node' : 'nodes'} grouped
                  </div>
                </div>
                {/* Cluster Body */}
                <div className="p-4">
                  <div className="text-gray-300 text-xs text-center mb-3">
                    Department Cluster
                  </div>
                  <div className="flex justify-center mb-3">
                    <div className="flex -space-x-2">
                      {node.nodes?.slice(0, 5).map((subNode: Node, idx: number) => (
                        <div
                          key={idx}
                          className="w-8 h-8 rounded-full border-2 border-gray-800 flex items-center justify-center text-xs font-bold text-white shadow-lg"
                          style={{ 
                            backgroundColor: subNode.department ? getColorByDepartment(subNode.department, subNode.type) : '#6366f1',
                            zIndex: 5 - idx
                          }}
                          title={subNode.title}
                        >
                          {subNode.title.charAt(0).toUpperCase()}
                        </div>
                      ))}
                      {node.nodeCount && node.nodeCount > 5 && (
                        <div className="w-8 h-8 rounded-full border-2 border-gray-800 bg-gray-600 flex items-center justify-center text-xs font-bold text-white shadow-lg">
                          +{node.nodeCount - 5}
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Department breakdown */}
                  <div className="text-xs text-gray-400 text-center">
                    <div className="font-semibold mb-1">Contains:</div>
                    <div className="space-y-1">
                      {(() => {
                        const deptCounts = new Map<string, number>();
                        node.nodes?.forEach((n: Node) => {
                          const dept = n.department || 'No Department';
                          deptCounts.set(dept, (deptCounts.get(dept) || 0) + 1);
                        });
                        return Array.from(deptCounts.entries()).map(([dept, count]) => (
                          <div key={dept} className="flex justify-between items-center">
                            <span className="truncate">{dept}</span>
                            <span className="ml-2 text-blue-300">{count}</span>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            ) : node.type === 'department' ? (
              <div className="bg-gray-800 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[200px] max-w-[220px]">
                {/* Header */}
                <div 
                  className="px-4 py-3 border-b"
                  style={{ 
                    backgroundColor: node.department ? getColorByDepartment(node.department, 'department') : '#f59e0b',
                    borderBottomColor: node.department ? getColorByDepartment(node.department, 'department') : '#f59e0b'
                  }}
                >
                  <div className="text-white font-bold text-sm text-center">
                    {node.title}
                  </div>
                </div>
                {/* Body */}
                <div className="p-4">
                  <div className="text-gray-300 text-xs text-center leading-relaxed">
                    {node.description || 'Department overview and responsibilities'}
                  </div>
                </div>
              </div>
            ) : (
              <div 
                className="border border-gray-600 rounded-lg shadow-xl p-4 min-w-[140px] max-w-[160px]"
                style={{ 
                  backgroundColor: node.department ? getColorByDepartment(node.department, node.type) : '#374151'
                }}
              >
                <div className="text-center">
                  <div className="text-white font-semibold text-sm mb-1">
                    {node.title}
                  </div>
                  <div className="text-gray-200 text-xs">
                    {node.type || 'Node'}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
      </div>
      
      {/* Status overlay */}
      <div className="absolute top-4 left-4 bg-gray-800 bg-opacity-95 rounded-lg p-3 shadow-lg text-sm text-gray-300 border border-gray-600 max-w-xs">
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Zoom:</span>
            <span className="font-mono">{zoomLevel.toFixed(1)}x</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Delete Mode:</span>
            <span className={`font-medium ${isDeleteMode ? 'text-red-400' : 'text-green-400'}`}>
              {isDeleteMode ? 'ON' : 'OFF'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Nodes:</span>
            <span className="font-mono">{layoutNodes.length}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Connections:</span>
            <span className="font-mono">{connections.length}</span>
          </div>
        </div>
      </div>
    </main>
    <FloatingButton
      onShowConnectionInstruction={handleShowConnectionInstruction}
      onZoomIn={handleZoomIn}
      onZoomOut={handleZoomOut}
      onResetView={handleResetView}
      onFitToScreen={handleFitToScreen}
      onToggleDeleteMode={handleToggleDeleteMode}
      isDeleteMode={isDeleteMode}
      onCreateNode={handleCreateNode}
    />
  </div>
);
}

export default App;