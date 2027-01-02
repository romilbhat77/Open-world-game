import * as THREE from 'three';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import './index.css';

// Guard against undefined elements in Object3D children arrays during traversal
if (typeof THREE.Object3D.prototype.traverse === 'function') {
  THREE.Object3D.prototype.traverse = function (callback: (object: THREE.Object3D) => void) {
    callback(this);
    const children = this.children;
    if (Array.isArray(children)) {
      for (let i = 0, l = children.length; i < l; i++) {
        const child = children[i];
        if (child && typeof child.traverse === 'function') {
          child.traverse(callback);
        }
      }
    }
  };
}
if (typeof THREE.Object3D.prototype.traverseVisible === 'function') {
  THREE.Object3D.prototype.traverseVisible = function (callback: (object: THREE.Object3D) => void) {
    if (this.visible === false) return;
    callback(this);
    const children = this.children;
    if (Array.isArray(children)) {
      for (let i = 0, l = children.length; i < l; i++) {
        const child = children[i];
        if (child && typeof child.traverseVisible === 'function') {
          child.traverseVisible(callback);
        }
      }
    }
  };
}

window.addEventListener('unhandledrejection', (event) => {
  event.preventDefault();
  console.warn('[UnhandledRejection]', event.reason);
});

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  );
}

