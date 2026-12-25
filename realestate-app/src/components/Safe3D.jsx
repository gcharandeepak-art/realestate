import React from 'react';

// Wraps a 3D scene. If the phone cannot do 3D (no WebGL: old phones, some in-app browsers,
// battery saver) the scene is simply left out instead of taking the whole page down with it.
export default class Safe3D extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.warn('3D scene turned off:', err?.message || err); }
  render() { return this.state.failed ? (this.props.fallback ?? null) : this.props.children; }
}
