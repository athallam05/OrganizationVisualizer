# Organization Visualizer

A comprehensive React/TypeScript application for visualizing organizational structures with advanced interactive features optimized for mobile devices.

## 🎯 Features

### Core Functionality
- **Force-Directed Graph Layout**: Uses D3.js physics simulation for organic, automatic node positioning
- **Interactive Node Management**: Create, connect, and delete nodes with intuitive gestures
- **Smart Clustering**: Automatic department-based clustering when zoomed out (below 0.6x zoom)
- **Edge Bundling**: Groups similar connections to reduce visual clutter
- **Infinite Workspace**: Pan and zoom across a large virtual canvas

### Mobile Optimization
- **Thumb-Friendly UI**: Floating action button with expandable menu optimized for thumb reach
- **Touch Gestures**: Pinch-to-zoom, touch panning, and direct node manipulation
- **Haptic Feedback**: Tactile feedback system with native vibration and audio fallbacks
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Touch-Optimized Areas**: Large touch targets for easy interaction

### Visual Enhancements
- **Department Color Coding**: Automatic color assignment based on department
- **Smooth Animations**: Framer Motion-powered transitions and micro-interactions
- **Dynamic Clustering**: Cluster size scales with the number of contained nodes
- **Connection Bundling**: Visual grouping of similar connections with enhanced styling
- **Status Indicators**: Real-time feedback for different interaction modes

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn package manager

### Installation
1. Clone the repository
2. Navigate to the project directory
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm start
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production
```bash
npm run build
```

## 🎮 How to Use

### Basic Navigation
- **Pan**: Click and drag on empty space or use single-finger touch
- **Zoom**: Use mouse wheel or pinch-to-zoom on mobile devices
- **Reset View**: Click the home icon in the floating menu
- **Fit to Screen**: Click the fit icon to automatically size the graph

### Node Management
- **Create Node**: Click the "+" button in the floating menu
- **Connect Nodes**: Click the link icon, then select source and target nodes
- **Delete Nodes**: Click the trash icon to enter delete mode, then click nodes to remove them
- **Drag Nodes**: Click and drag nodes to reposition them

### Advanced Features
- **Clustering**: Automatically activates when zoomed out - groups nodes by department
- **Connection Bundling**: Similar connections are visually grouped together
- **Temporary Connections**: Drag nodes near each other to create temporary connections
- **Permanent Connections**: Double-click temporary connections to make them permanent

### Mobile Gestures
- **Pinch-to-Zoom**: Use two fingers to zoom in and out
- **Touch Pan**: Single finger to pan around the workspace
- **Node Drag**: Touch and drag nodes directly
- **Haptic Feedback**: Feel vibrations when creating connections or nodes

## 🏗️ Architecture

### Single File Structure
The entire application is contained in a single `OrganizationVisualizer.tsx` file, making it easy to deploy and maintain.

### Key Components
- **App**: Main application component with state management
- **useForceLayout**: Custom hook for D3.js force simulation
- **FloatingButton**: Thumb-optimized action menu
- **NodeCreationModal**: Form for creating new nodes
- **Header**: Application header with title

### State Management
- **Nodes**: Array of organizational nodes with positions and metadata
- **Connections**: Array of connections between nodes
- **Interaction Modes**: Connection mode, delete mode, and normal mode
- **View State**: Zoom level, pan offset, and clustering status

### Performance Optimizations
- **Simulation Management**: Efficient D3.js force simulation with proper cleanup
- **Rendering Optimization**: Conditional rendering based on zoom level and clustering
- **Touch Handling**: Optimized touch event handling with proper event prevention
- **Memory Management**: Proper cleanup of simulations and event listeners

## 🎨 Customization

### Department Colors
Modify the `departmentColors` object to customize the color scheme:
```typescript
const departmentColors: Record<string, string> = {
  'Engineering': '#3b82f6',
  'Marketing': '#ef4444',
  // Add more departments...
};
```

### Node Types
The application supports three node types:
- **Person**: Individual employees with role and status
- **Department**: Organizational units with descriptions
- **Cluster**: Automatic groupings of related nodes

### Interaction Modes
- **Normal**: Default mode for navigation and node dragging
- **Connection**: Mode for creating connections between nodes
- **Delete**: Mode for removing nodes from the graph

## 🔧 Technical Details

### Dependencies
- **React 18**: Modern React with hooks and concurrent features
- **TypeScript**: Type-safe development with comprehensive type definitions
- **D3.js Force**: Physics-based graph layout simulation
- **Framer Motion**: Smooth animations and transitions
- **React Icons**: Comprehensive icon library

### Browser Support
- **Modern Browsers**: Chrome, Firefox, Safari, Edge (latest versions)
- **Mobile Browsers**: iOS Safari, Chrome Mobile, Samsung Internet
- **Touch Support**: Full touch gesture support with haptic feedback

### Performance Considerations
- **Large Datasets**: Optimized for graphs with hundreds of nodes
- **Mobile Performance**: Efficient rendering and touch handling
- **Memory Usage**: Proper cleanup prevents memory leaks
- **Battery Life**: Optimized haptic feedback and animations

## 🐛 Troubleshooting

### Common Issues
1. **Haptic feedback not working**: Ensure device supports vibration API or check audio permissions
2. **Touch gestures not responding**: Check if touch events are being prevented by other elements
3. **Performance issues**: Reduce the number of nodes or disable clustering for large datasets
4. **Layout not updating**: Check if the force simulation is properly initialized

### Debug Mode
Enable console logging by checking the browser's developer tools for detailed information about:
- Force simulation updates
- Touch event handling
- Node and connection state changes
- Performance metrics

## 📱 Mobile Optimization

### Touch Targets
- Minimum 44px touch targets for all interactive elements
- Thumb-friendly positioning of floating action button
- Large node interaction areas

### Gesture Support
- Pinch-to-zoom with center point calculation
- Single-finger panning with momentum
- Direct node manipulation with touch
- Haptic feedback for all major interactions

### Responsive Design
- Adaptive layouts for different screen sizes
- Mobile-first CSS with progressive enhancement
- Optimized font sizes and spacing for mobile viewing

## 🎯 Future Enhancements

### Planned Features
- **Export/Import**: Save and load organizational charts
- **Advanced Filtering**: Filter nodes by department, role, or status
- **Search Functionality**: Find specific nodes quickly
- **Collaborative Editing**: Real-time multi-user editing
- **Advanced Analytics**: Organizational insights and metrics

### Performance Improvements
- **WebGL Rendering**: Hardware-accelerated rendering for large graphs
- **Virtual Scrolling**: Efficient rendering of large datasets
- **Caching**: Intelligent caching of layout calculations
- **Worker Threads**: Background processing for complex calculations

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.

---

**Organization Visualizer** - Making organizational relationships visual and interactive on any device. 