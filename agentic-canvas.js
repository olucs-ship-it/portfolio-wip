/**
 * AgenticArchitectureCanvas
 * Reusable, data-driven SVG + CSS + JS component representing an
 * agentic AI software developer's orchestration architecture.
 */
class AgenticArchitectureCanvas {
  constructor(container, options = {}) {
    this.container = typeof container === 'string'
      ? document.querySelector(container)
      : container;
    if (!this.container) return;

    this.nodes = options.nodes || [
      {
        id: 'agent',
        label: 'AGENT',
        role: 'Orchestrator',
        x: 245,
        y: 240,
        r: 28,
        accent: 'purple',
        shape: 'hex',
        desc: 'Central orchestrator: decomposes goals, delegates tasks, and verifies outputs.'
      },
      {
        id: 'plan',
        label: 'PLAN',
        role: 'Architecture',
        x: 115,
        y: 115,
        r: 20,
        accent: 'purple',
        shape: 'diamond',
        desc: 'Breaks requirements into ordered steps, constraints, and file targets.'
      },
      {
        id: 'ui',
        label: 'UI',
        role: 'Interface',
        x: 385,
        y: 110,
        r: 20,
        accent: 'amber',
        shape: 'rect',
        desc: 'Builds accessible, responsive components and interaction states.'
      },
      {
        id: 'api',
        label: 'API',
        role: 'Logic & Tools',
        x: 410,
        y: 275,
        r: 20,
        accent: 'amber',
        shape: 'circle',
        desc: 'Connects endpoints, tool calls, and deterministic validation.'
      },
      {
        id: 'data',
        label: 'DATA',
        role: 'State & Context',
        x: 105,
        y: 355,
        r: 20,
        accent: 'amber',
        shape: 'octagon',
        desc: 'Manages schemas, state persistence, and context retrieval.'
      },
      {
        id: 'deploy',
        label: 'DEPLOY',
        role: 'Verification',
        x: 335,
        y: 425,
        r: 22,
        accent: 'green',
        shape: 'circle',
        desc: 'Runs checks, builds production bundles, and ships safely.'
      }
    ];

    this.edges = options.edges || [
      { id: 'agent-plan', from: 'agent', to: 'plan', type: 'orchestrate' },
      { id: 'agent-ui', from: 'agent', to: 'ui', type: 'process' },
      { id: 'agent-api', from: 'agent', to: 'api', type: 'process' },
      { id: 'agent-data', from: 'agent', to: 'data', type: 'process' },
      { id: 'agent-deploy', from: 'agent', to: 'deploy', type: 'success' },
      { id: 'plan-ui', from: 'plan', to: 'ui', type: 'secondary' },
      { id: 'ui-api', from: 'ui', to: 'api', type: 'secondary' },
      { id: 'data-deploy', from: 'data', to: 'deploy', type: 'secondary' }
    ];

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.selectedId = null;
    this.hoveredId = null;
    this.phase = this.reducedMotion ? 5 : 0;
    this.timers = [];
    this.isVisible = true;
    this.observer = null;

    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);

    this.render();
    this.bindEvents();

    if (this.reducedMotion) {
      this.setPhase(5);
    } else {
      this.startSequence();
    }
  }

  _getNode(id) {
    return this.nodes.find((n) => n.id === id);
  }

  _nodeShapeMarkup(node) {
    const { x, y, r, shape } = node;
    if (shape === 'hex') {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`);
      }
      return `<polygon class="agentic-node-shape" points="${pts.join(' ')}" />`;
    }
    if (shape === 'diamond') {
      const pts = `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
      return `<polygon class="agentic-node-shape" points="${pts}" />`;
    }
    if (shape === 'rect') {
      const s = r * 1.65;
      return `<rect class="agentic-node-shape" x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="5" />`;
    }
    if (shape === 'octagon') {
      const k = r * 0.42;
      const pts = [
        `${x - k},${y - r}`, `${x + k},${y - r}`,
        `${x + r},${y - k}`, `${x + r},${y + k}`,
        `${x + k},${y + r}`, `${x - k},${y + r}`,
        `${x - r},${y + k}`, `${x - r},${y - k}`
      ].join(' ');
      return `<polygon class="agentic-node-shape" points="${pts}" />`;
    }
    return `<circle class="agentic-node-shape" cx="${x}" cy="${y}" r="${r}" />`;
  }

  render() {
    const edgesMarkup = this.edges.map((edge) => {
      const from = this._getNode(edge.from);
      const to = this._getNode(edge.to);
      if (!from || !to) return '';
      const mx = (from.x + to.x) / 2;
      const my = (from.y + to.y) / 2;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const cx = mx - dy * 0.12;
      const cy = my + dx * 0.12;
      const d = `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
      return `
        <g class="agentic-edge-group" data-edge="${edge.id}" data-from="${edge.from}" data-to="${edge.to}" data-type="${edge.type}">
          <path id="path-${edge.id}" class="agentic-edge" d="${d}" fill="none" />
          <circle class="agentic-signal" r="2.6" cx="0" cy="0">
            <animateMotion dur="2.2s" repeatCount="indefinite" begin="0s">
              <mpath href="#path-${edge.id}" />
            </animateMotion>
          </circle>
        </g>
      `;
    }).join('');

    const nodesMarkup = this.nodes.map((node) => `
      <g class="agentic-node" data-id="${node.id}" data-accent="${node.accent}"
         tabindex="0" role="button" aria-pressed="false"
         aria-label="${node.label} node: ${node.role}. ${node.desc}">
        <circle class="agentic-node-ring" cx="${node.x}" cy="${node.y}" r="${node.r + 7}" />
        ${this._nodeShapeMarkup(node)}
        <text class="agentic-node-label" x="${node.x}" y="${node.y + node.r + 17}" text-anchor="middle">${node.label}</text>
      </g>
    `).join('');

    this.container.innerHTML = `
      <div class="agentic-canvas-inner">
        <svg class="agentic-svg" viewBox="0 0 500 500" role="img"
             aria-label="Interactive agentic software architecture diagram">
          <g class="agentic-edges-layer">${edgesMarkup}</g>
          <g class="agentic-nodes-layer">${nodesMarkup}</g>
        </svg>
        <div class="agentic-inspector" aria-live="polite">
          <span class="agentic-inspector-tag" data-accent="purple">BLUEPRINT</span>
          <span class="agentic-inspector-text">Select or hover a node to inspect orchestration flow.</span>
        </div>
      </div>
    `;

    this.svg = this.container.querySelector('.agentic-svg');
    this.inspectorTag = this.container.querySelector('.agentic-inspector-tag');
    this.inspectorText = this.container.querySelector('.agentic-inspector-text');
  }

  bindEvents() {
    const nodeEls = this.container.querySelectorAll('.agentic-node');
    nodeEls.forEach((el) => {
      const id = el.getAttribute('data-id');
      el.addEventListener('mouseenter', () => {
        this.hoveredId = id;
        this.updateHighlight();
      });
      el.addEventListener('mouseleave', () => {
        this.hoveredId = null;
        this.updateHighlight();
      });
      el.addEventListener('focus', () => {
        this.hoveredId = id;
        this.updateHighlight();
      });
      el.addEventListener('blur', () => {
        this.hoveredId = null;
        this.updateHighlight();
      });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectedId = this.selectedId === id ? null : id;
        this.updateHighlight();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.selectedId = this.selectedId === id ? null : id;
          this.updateHighlight();
        }
      });
    });

    this.container.addEventListener('click', () => {
      if (this.selectedId) {
        this.selectedId = null;
        this.updateHighlight();
      }
    });

    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    if (window.matchMedia('(hover: hover)').matches) {
      this.container.addEventListener('pointermove', this._onPointerMove);
      this.container.addEventListener('pointerleave', this._onPointerLeave);
    }

    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          this.isVisible = entry.isIntersecting;
          if (!this.reducedMotion) {
            if (this.isVisible && !document.hidden) {
              if (this.timers.length === 0) this.startSequence();
            } else {
              this.clearTimers();
            }
          }
        });
      }, { threshold: 0.15 });
      this.observer.observe(this.container);
    }
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape' && this.selectedId) {
      this.selectedId = null;
      this.updateHighlight();
    }
  }

  _handleVisibilityChange() {
    if (this.reducedMotion) return;
    if (document.hidden) {
      this.clearTimers();
    } else if (this.isVisible && this.timers.length === 0) {
      this.startSequence();
    }
  }

  _handlePointerMove(e) {
    if (!this.svg || this.reducedMotion) return;
    const rect = this.container.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    this.svg.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }

  _handlePointerLeave() {
    if (this.svg) {
      this.svg.style.transform = 'translate3d(0, 0, 0)';
    }
  }

  updateHighlight() {
    const activeId = this.hoveredId || this.selectedId;
    const nodeEls = this.container.querySelectorAll('.agentic-node');
    const edgeEls = this.container.querySelectorAll('.agentic-edge-group');

    nodeEls.forEach((el) => {
      const id = el.getAttribute('data-id');
      const isSelected = this.selectedId === id;
      el.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      el.classList.toggle('is-highlighted', activeId === id);
      el.classList.toggle('is-dimmed', Boolean(activeId && activeId !== id));
    });

    edgeEls.forEach((el) => {
      const from = el.getAttribute('data-from');
      const to = el.getAttribute('data-to');
      const connected = activeId && (from === activeId || to === activeId);
      el.classList.toggle('is-highlighted', Boolean(connected));
      el.classList.toggle('is-dimmed', Boolean(activeId && !connected));
    });

    if (activeId) {
      const node = this._getNode(activeId);
      if (node && this.inspectorTag && this.inspectorText) {
        this.inspectorTag.textContent = node.label;
        this.inspectorTag.setAttribute('data-accent', node.accent);
        this.inspectorText.textContent = node.desc;
      }
    } else if (this.inspectorTag && this.inspectorText) {
      this.inspectorTag.textContent = 'BLUEPRINT';
      this.inspectorTag.setAttribute('data-accent', 'purple');
      this.inspectorText.textContent = 'Select or hover a node to inspect orchestration flow.';
    }
  }

  setPhase(phase) {
    this.phase = phase;
    this.container.setAttribute('data-phase', String(phase));
  }

  clearTimers() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
  }

  startSequence() {
    this.clearTimers();
    if (this.reducedMotion) {
      this.setPhase(5);
      return;
    }

    // ~5.5s assembly + ~5s calm completed state = ~10.5s cycle
    this.setPhase(1); // AGENT initialises
    this.timers.push(setTimeout(() => this.setPhase(2), 900));  // PLAN activates
    this.timers.push(setTimeout(() => this.setPhase(3), 2000)); // UI / API / DATA assemble
    this.timers.push(setTimeout(() => this.setPhase(4), 3600)); // Signals indicate execution
    this.timers.push(setTimeout(() => this.setPhase(5), 5400)); // DEPLOY turns green (calm idle)
    this.timers.push(setTimeout(() => {
      if (this.isVisible && !document.hidden) {
        this.startSequence();
      }
    }, 10600));
  }

  destroy() {
    this.clearTimers();
    if (this.observer) this.observer.disconnect();
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this.container.removeEventListener('pointermove', this._onPointerMove);
    this.container.removeEventListener('pointerleave', this._onPointerLeave);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('agentic-architecture-mount');
  if (mount) {
    window.agenticArchitecture = new AgenticArchitectureCanvas(mount);
  }
});
