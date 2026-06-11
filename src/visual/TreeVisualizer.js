class TreeVisualizer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.nodes = new Map();
        this.edges = [];
        this.particles = [];
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        this.colors = {
            nodeDefault: '#1a1a3e',
            nodeInsert: '#00ff88',
            nodeCompare: '#ffd700',
            nodeTraverse: '#00bfff',
            nodeRotate: '#ff6b6b',
            edgeDefault: '#555',
            edgeActive: '#00ff88',
            text: '#e0e0e0'
        };
        
        this.startRenderLoop();
        console.log('[Visualizer] Ready');
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.panelWidth = 220;
        this.margin = 30;
        this.availableWidth = Math.max(400, this.canvas.width - this.panelWidth - this.margin * 2);
        this.centerX = this.panelWidth + this.margin + (this.availableWidth / 2);
        this.topY = 100;
    }

    addNode(id, value, parentId, depth, direction) {
        this.nodes.set(id, {
            id,
            value,
            x: this.centerX,
            y: this.topY,
            targetX: this.centerX,
            targetY: this.topY,
            currentX: this.centerX,
            currentY: this.topY,
            radius: 0,
            targetRadius: 24,
            color: this.colors.nodeInsert,
            glow: 1,
            depth: 0,
            parentId,
            direction,
            birthTime: Date.now(),
            rbColor: null
        });
    }

    // BULLETPROOF: Level-order layout — every level gets evenly spaced nodes
    syncFromTree(rootNode) {
        if (!rootNode) {
            console.log('[sync] rootNode is null');
            this.edges = [];
            return;
        }

        // Step 1: Collect nodes level by level
        const levels = [];
        let current = [rootNode];
        
        while (current.length > 0) {
            levels.push([...current]);
            const next = [];
            for (const node of current) {
                if (node.left) next.push(node.left);
                if (node.right) next.push(node.right);
            }
            current = next;
        }

        console.log(`[sync] Levels: ${levels.length}, Total nodes: ${levels.flat().length}`);

        // Step 2: Position each level evenly across available width
        const maxNodesInLevel = Math.max(...levels.map(l => l.length), 1);
        const spacing = Math.min(70, this.availableWidth / maxNodesInLevel);
        
        levels.forEach((level, depth) => {
            const levelWidth = level.length * spacing;
            const startX = this.centerX - (levelWidth / 2) + (spacing / 2);
            
            level.forEach((treeNode, index) => {
                const x = startX + index * spacing;
                const y = this.topY + depth * 80;
                
                let vNode = this.nodes.get(treeNode.id);
                if (!vNode) {
                    // Create if missing
                    vNode = {
                        id: treeNode.id,
                        value: treeNode.value,
                        x, y, currentX: x, currentY: y,
                        targetX: x, targetY: y,
                        radius: 24, targetRadius: 24,
                        color: this.colors.nodeDefault,
                        glow: 1, depth, parentId: null, direction: 'root',
                        birthTime: Date.now(),
                        rbColor: treeNode.color || null
                    };
                    this.nodes.set(treeNode.id, vNode);
                    console.log(`[sync] Created node ${treeNode.value} at (${x.toFixed(0)}, ${y})`);
                } else {
                    // Move existing node
                    vNode.targetX = x;
                    vNode.targetY = y;
                    vNode.depth = depth;
                    if (treeNode.color) vNode.rbColor = treeNode.color;
                }
            });
        });

        // Step 3: Rebuild edges from actual tree structure
        this.edges = [];
        const addEdge = (parent, child, direction) => {
            if (!parent || !child) return;
            const vChild = this.nodes.get(child.id);
            if (vChild) {
                vChild.parentId = parent.id;
                vChild.direction = direction;
                this.edges.push({
                    from: parent.id,
                    to: child.id,
                    color: this.colors.edgeDefault
                });
            }
        };

        levels.forEach(level => {
            level.forEach(node => {
                addEdge(node, node.left, 'left');
                addEdge(node, node.right, 'right');
            });
        });

        // Step 4: Remove visual nodes not in tree anymore
        const treeIds = new Set(levels.flat().map(n => n.id));
        for (const [id, vNode] of this.nodes) {
            if (!treeIds.has(id)) {
                console.log(`[sync] Removing orphaned ${vNode.value}`);
                this.nodes.delete(id);
            }
        }

        this.updateStats();
        console.log(`[sync] Done. Visual nodes: ${this.nodes.size}, Edges: ${this.edges.length}`);
    }

    onCompare(nodeId) {
        const node = this.nodes.get(nodeId);
        if (node) {
            node.color = this.colors.nodeCompare;
            node.glow = 2.5;
            this.particles.push(new PulseParticle(node.x, node.y, this.colors.nodeCompare));
        }
    }

    onTraverse(fromId, direction) {
        const from = this.nodes.get(fromId);
        if (!from) return;
        
        const edge = this.edges.find(e => 
            e.from === fromId && 
            this.nodes.get(e.to)?.direction === direction
        );
        
        if (edge) {
            const to = this.nodes.get(edge.to);
            if (to) {
                this.particles.push(new TravelParticle(
                    from.currentX, from.currentY, 
                    to.currentX, to.currentY, 
                    this.colors.nodeTraverse
                ));
            }
        }
    }

    onRotate(pivotId, newRootId) {
        const pivot = this.nodes.get(pivotId);
        const newRoot = this.nodes.get(newRootId);
        
        if (pivot) { pivot.color = this.colors.nodeRotate; pivot.glow = 3; }
        if (newRoot) { newRoot.color = this.colors.nodeRotate; newRoot.glow = 3; }
        
        for (let i = 0; i < 12; i++) {
            this.particles.push(new ExplosionParticle(
                pivot?.currentX || this.centerX, 
                pivot?.currentY || this.topY, 
                this.colors.nodeRotate
            ));
        }
        this.screenFlash = 1;
    }

    onRecolor(recolors) {
        recolors.forEach(({ nodeId, newColor }) => {
            const node = this.nodes.get(nodeId);
            if (node) {
                node.rbColor = newColor;
                node.glow = 2.5;
                const flashColor = newColor === 'RED' ? '#ff4444' : '#4444ff';
                this.particles.push(new PulseParticle(node.currentX, node.currentY, flashColor));
            }
        });
    }

    setLastEvent(text) {
        document.getElementById('lastEvent').textContent = text;
    }

    updateStats() {
        document.getElementById('nodeCount').textContent = this.nodes.size;
        let height = 0;
        this.nodes.forEach(n => height = Math.max(height, n.depth + 1));
        document.getElementById('treeHeight').textContent = height;
    }

    startRenderLoop() {
        const loop = () => {
            this.update();
            this.draw();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    update() {
        this.nodes.forEach(node => {
            node.currentX += (node.targetX - node.currentX) * 0.15;
            node.currentY += (node.targetY - node.currentY) * 0.15;
            node.radius += (node.targetRadius - node.radius) * 0.1;
            node.glow *= 0.95;
            if (node.glow < 1) node.glow = 1;
            
            const age = Date.now() - node.birthTime;
            if (age > 500 && node.color !== this.colors.nodeDefault) {
                node.color = this.colors.nodeDefault;
            }
        });

        this.particles = this.particles.filter(p => {
            p.update();
            return p.alive;
        });

        if (this.screenFlash > 0) {
            this.screenFlash *= 0.9;
            if (this.screenFlash < 0.01) this.screenFlash = 0;
        }
    }

    draw() {
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.3)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.screenFlash > 0) {
            this.ctx.fillStyle = `rgba(255, 50, 50, ${this.screenFlash * 0.2})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        this.edges.forEach(edge => {
            const from = this.nodes.get(edge.from);
            const to = this.nodes.get(edge.to);
            if (from && to) this.drawEdge(from, to, edge);
        });

        this.nodes.forEach(node => this.drawNode(node));
        this.particles.forEach(p => p.draw(this.ctx));
    }

        drawNode(node) {
        const { currentX: x, currentY: y, radius, color: eventColor, glow, value, rbColor } = node;
        
        // Skip off-screen
        if (x < -100 || x > this.canvas.width + 100 || y < -100 || y > this.canvas.height + 100) return;
        
        let fillColor = '#0f0f23';
        let strokeColor = '#666666';  // FIXED: Always 6-digit hex
        
        if (rbColor === 'RED') {
            fillColor = '#2a0a0a';
            strokeColor = '#ff3333';
        } else if (rbColor === 'BLACK') {
            fillColor = '#0a0a1a';
            strokeColor = '#888888';  // FIXED: 6-digit
        }
        
        const age = Date.now() - node.birthTime;
        const eventActive = eventColor !== this.colors.nodeDefault && (glow > 1.2 || age < 500);
        if (eventActive) strokeColor = eventColor;
        
        // FIXED: Convert hex to rgba for gradients instead of string concatenation
        const hexToRgba = (hex, alpha) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        };
        
        if (glow > 1) {
            const glowRadius = radius * glow * 2;
            const grad = this.ctx.createRadialGradient(x, y, radius, x, y, glowRadius);
            grad.addColorStop(0, hexToRgba(strokeColor, 0.25));
            grad.addColorStop(1, 'transparent');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
        }
        
        // Circle
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = fillColor;
        this.ctx.fill();
        this.ctx.strokeStyle = strokeColor;
        this.ctx.lineWidth = eventActive ? 2.5 : 1.5;
        this.ctx.stroke();
        
        // Inner highlight - FIXED
        const innerGrad = this.ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
        innerGrad.addColorStop(0, hexToRgba(strokeColor, 0.15));
        innerGrad.addColorStop(1, 'transparent');
        this.ctx.fillStyle = innerGrad;
        this.ctx.fill();
        
        // Text
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 12px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(value, x, y);
        
        // Color indicator dot for RB
        if (rbColor) {
            this.ctx.beginPath();
            this.ctx.arc(x + radius - 6, y - radius + 6, 3, 0, Math.PI * 2);
            this.ctx.fillStyle = rbColor === 'RED' ? '#ff4444' : '#222222';
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 0.5;
            this.ctx.stroke();
        }
    }

    drawEdge(from, to, edge) {
        this.ctx.beginPath();
        this.ctx.moveTo(from.currentX, from.currentY);
        this.ctx.lineTo(to.currentX, to.currentY);
        this.ctx.strokeStyle = edge.color;
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();
    }

    clear() {
        this.nodes.clear();
        this.edges = [];
        this.particles = [];
        this.updateStats();
    }
}

class PulseParticle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.radius = 18; this.maxRadius = 50; this.alive = true; this.opacity = 1;
    }
    update() {
        this.radius += 2;
        this.opacity = 1 - (this.radius / this.maxRadius);
        if (this.radius > this.maxRadius) this.alive = false;
    }
    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.strokeStyle = this.color + Math.floor(this.opacity * 255).toString(16).padStart(2, '0');
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
}

class TravelParticle {
    constructor(x1, y1, x2, y2, color) {
        this.x = x1; this.y = y1; this.x1 = x1; this.y1 = y1;
        this.x2 = x2; this.y2 = y2; this.color = color;
        this.progress = 0; this.alive = true;
    }
    update() {
        this.progress += 0.08;
        if (this.progress >= 1) this.alive = false;
        this.x = this.x1 + (this.x2 - this.x1) * this.progress;
        this.y = this.y1 + (this.y2 - this.y1) * this.progress;
    }
    draw(ctx) {
        ctx.beginPath(); ctx.arc(this.x, this.y, 4, 0, Math.PI * 2); ctx.fillStyle = this.color; ctx.fill();
        ctx.beginPath(); ctx.arc(this.x, this.y, 7, 0, Math.PI * 2); ctx.fillStyle = this.color + '30'; ctx.fill();
    }
}

class ExplosionParticle {
    constructor(x, y, color) {
        this.x = x; this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 4;
        this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
        this.color = color; this.life = 1; this.alive = true; this.size = 2 + Math.random() * 3;
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        this.vx *= 0.96; this.vy *= 0.96;
        this.life -= 0.025;
        if (this.life <= 0) this.alive = false;
    }
    draw(ctx) {
        const alpha = Math.floor(this.life * 255).toString(16).padStart(2, '0');
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
        ctx.fillStyle = this.color + alpha; ctx.fill();
    }
}

export default TreeVisualizer;