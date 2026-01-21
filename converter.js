// Global Variables
let scene, camera, renderer, controls;
let currentModel = null;
let currentFile = null;
let conversionsLeft = parseInt(localStorage.getItem('conversionsLeft') || '5');
let isPremium = localStorage.getItem('isPremium') === 'true';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    updateConversionsDisplay();
    initThreeJS();
});

// Event Listeners
function initEventListeners() {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const convertBtn = document.getElementById('convertBtn');
    const removeFileBtn = document.getElementById('removeFileBtn');
    const upgradeBtn = document.getElementById('upgradeBtn');

    // File upload
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    // Convert button
    convertBtn.addEventListener('click', handleConversion);

    // Remove file
    removeFileBtn.addEventListener('click', resetUpload);

    // Upgrade button
    upgradeBtn.addEventListener('click', openPremiumModal);
}

// Three.js Initialization
function initThreeJS() {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f2937);

    // Camera
    camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.set(0, 0, 5);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight2.position.set(-5, -5, -5);
    scene.add(directionalLight2);

    // Grid
    const gridHelper = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
    scene.add(gridHelper);

    // Controls (simple rotation)
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    renderer.domElement.addEventListener('mousedown', () => {
        isDragging = true;
    });

    renderer.domElement.addEventListener('mousemove', (e) => {
        if (isDragging && currentModel) {
            const deltaX = e.offsetX - previousMousePosition.x;
            const deltaY = e.offsetY - previousMousePosition.y;

            currentModel.rotation.y += deltaX * 0.01;
            currentModel.rotation.x += deltaY * 0.01;
        }
        previousMousePosition = { x: e.offsetX, y: e.offsetY };
    });

    renderer.domElement.addEventListener('mouseup', () => {
        isDragging = false;
    });

    // Handle window resize
    window.addEventListener('resize', onWindowResize, false);

    // Animate
    animate();
}

function animate() {
    requestAnimationFrame(animate);

    // Auto-rotate when not dragging
    if (currentModel && !renderer.domElement.matches(':active')) {
        currentModel.rotation.y += 0.005;
    }

    renderer.render(scene, camera);
}

function onWindowResize() {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

function resetCamera() {
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    if (currentModel) {
        currentModel.rotation.set(0, 0, 0);
    }
}

// File Handling
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    // Check file type
    const validExtensions = ['stl', 'obj', 'fbx', 'glb', 'gltf'];
    const extension = file.name.split('.').pop().toLowerCase();

    if (!validExtensions.includes(extension)) {
        alert('Format non supporté. Utilisez: STL, OBJ, FBX, GLB, GLTF');
        return;
    }

    currentFile = file;

    // Update UI
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileSize').textContent = formatFileSize(file.size);
    document.getElementById('fileInfo').classList.remove('hidden');
    document.getElementById('previewSection').classList.remove('hidden');
    document.getElementById('conversionSection').classList.remove('hidden');

    // Load 3D model
    load3DModel(file);
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function load3DModel(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    const reader = new FileReader();

    reader.onload = function(e) {
        const data = e.target.result;

        // Remove previous model
        if (currentModel) {
            scene.remove(currentModel);
        }

        try {
            switch (extension) {
                case 'stl':
                    loadSTL(data);
                    break;
                case 'obj':
                    loadOBJ(data);
                    break;
                case 'glb':
                case 'gltf':
                    loadGLTF(data);
                    break;
                default:
                    // For unsupported loaders, create a placeholder
                    createPlaceholder();
            }
        } catch (error) {
            console.error('Error loading model:', error);
            createPlaceholder();
        }
    };

    if (extension === 'glb') {
        reader.readAsArrayBuffer(file);
    } else {
        reader.readAsText(file);
    }
}

function loadSTL(data) {
    // Simple STL ASCII parser
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const normals = [];

    // Parse ASCII STL
    const lines = data.split('\n');
    let currentNormal = null;

    for (let line of lines) {
        line = line.trim();

        if (line.startsWith('facet normal')) {
            const parts = line.split(/\s+/);
            currentNormal = [
                parseFloat(parts[2]),
                parseFloat(parts[3]),
                parseFloat(parts[4])
            ];
        } else if (line.startsWith('vertex')) {
            const parts = line.split(/\s+/);
            vertices.push(
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3])
            );
            if (currentNormal) {
                normals.push(...currentNormal);
            }
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

    const material = new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        metalness: 0.3,
        roughness: 0.4
    });

    currentModel = new THREE.Mesh(geometry, material);
    centerAndScaleModel(currentModel);
    scene.add(currentModel);
}

function loadOBJ(data) {
    // Simple OBJ parser
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const indices = [];
    const tempVertices = [];

    const lines = data.split('\n');

    for (let line of lines) {
        line = line.trim();
        const parts = line.split(/\s+/);

        if (parts[0] === 'v') {
            tempVertices.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3])
            ]);
        } else if (parts[0] === 'f') {
            // Parse face (support v, v/vt, v/vt/vn formats)
            for (let i = 1; i <= 3; i++) {
                const vertexIndex = parseInt(parts[i].split('/')[0]) - 1;
                vertices.push(...tempVertices[vertexIndex]);
            }
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        metalness: 0.3,
        roughness: 0.4
    });

    currentModel = new THREE.Mesh(geometry, material);
    centerAndScaleModel(currentModel);
    scene.add(currentModel);
}

function loadGLTF(data) {
    // For GLTF/GLB, we'd need the GLTFLoader
    // Since we're using basic Three.js, create a placeholder
    createPlaceholder();
}

function createPlaceholder() {
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        metalness: 0.3,
        roughness: 0.4
    });

    currentModel = new THREE.Mesh(geometry, material);
    scene.add(currentModel);
}

function centerAndScaleModel(model) {
    // Center the model
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);

    // Scale to fit in view
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 3 / maxDim;
    model.scale.setScalar(scale);
}

function resetUpload() {
    currentFile = null;
    document.getElementById('fileInput').value = '';
    document.getElementById('fileInfo').classList.add('hidden');
    document.getElementById('previewSection').classList.add('hidden');
    document.getElementById('conversionSection').classList.add('hidden');

    if (currentModel) {
        scene.remove(currentModel);
        currentModel = null;
    }
}

// Conversion
function handleConversion() {
    if (!currentFile) {
        alert('Veuillez d\'abord sélectionner un fichier');
        return;
    }

    // Check conversions limit
    if (!isPremium && conversionsLeft <= 0) {
        openLimitModal();
        return;
    }

    const outputFormat = document.querySelector('input[name="outputFormat"]:checked').value;
    const inputFormat = currentFile.name.split('.').pop().toLowerCase();

    if (inputFormat === outputFormat) {
        alert('Le format de sortie doit être différent du format d\'entrée');
        return;
    }

    // Perform conversion
    convertFile(currentFile, inputFormat, outputFormat);

    // Update conversions count
    if (!isPremium) {
        conversionsLeft--;
        localStorage.setItem('conversionsLeft', conversionsLeft.toString());
        updateConversionsDisplay();
    }
}

function convertFile(file, fromFormat, toFormat) {
    // Show loading
    const convertBtn = document.getElementById('convertBtn');
    const originalText = convertBtn.innerHTML;
    convertBtn.innerHTML = '<div class="spinner"></div>';
    convertBtn.disabled = true;

    // Simulate conversion process
    setTimeout(() => {
        const reader = new FileReader();

        reader.onload = function(e) {
            const data = e.target.result;
            let convertedData;

            try {
                // Perform actual conversion based on formats
                convertedData = performConversion(data, fromFormat, toFormat);

                // Download converted file
                downloadFile(convertedData, file.name.replace(`.${fromFormat}`, `.${toFormat}`), toFormat);

                // Show success message
                showNotification('Conversion réussie !', 'success');
            } catch (error) {
                console.error('Conversion error:', error);
                showNotification('Erreur lors de la conversion', 'error');
            }

            // Reset button
            convertBtn.innerHTML = originalText;
            convertBtn.disabled = false;
        };

        if (fromFormat === 'glb' || toFormat === 'glb') {
            reader.readAsArrayBuffer(file);
        } else {
            reader.readAsText(file);
        }
    }, 1500);
}

function performConversion(data, fromFormat, toFormat) {
    // Parse input format
    let geometry;

    switch (fromFormat) {
        case 'stl':
            geometry = parseSTL(data);
            break;
        case 'obj':
            geometry = parseOBJ(data);
            break;
        default:
            throw new Error('Format non supporté pour la conversion');
    }

    // Export to output format
    switch (toFormat) {
        case 'stl':
            return exportToSTL(geometry);
        case 'obj':
            return exportToOBJ(geometry);
        case 'gltf':
            return exportToGLTF(geometry);
        default:
            throw new Error('Format de sortie non supporté');
    }
}

function parseSTL(data) {
    const vertices = [];
    const lines = data.split('\n');

    for (let line of lines) {
        line = line.trim();
        if (line.startsWith('vertex')) {
            const parts = line.split(/\s+/);
            vertices.push({
                x: parseFloat(parts[1]),
                y: parseFloat(parts[2]),
                z: parseFloat(parts[3])
            });
        }
    }

    return { vertices };
}

function parseOBJ(data) {
    const vertices = [];
    const faces = [];
    const lines = data.split('\n');

    for (let line of lines) {
        line = line.trim();
        const parts = line.split(/\s+/);

        if (parts[0] === 'v') {
            vertices.push({
                x: parseFloat(parts[1]),
                y: parseFloat(parts[2]),
                z: parseFloat(parts[3])
            });
        } else if (parts[0] === 'f') {
            const face = [];
            for (let i = 1; i < parts.length; i++) {
                face.push(parseInt(parts[i].split('/')[0]) - 1);
            }
            faces.push(face);
        }
    }

    return { vertices, faces };
}

function exportToSTL(geometry) {
    let stl = 'solid model\n';

    const vertices = geometry.vertices;
    for (let i = 0; i < vertices.length; i += 3) {
        stl += '  facet normal 0 0 0\n';
        stl += '    outer loop\n';
        stl += `      vertex ${vertices[i].x} ${vertices[i].y} ${vertices[i].z}\n`;
        stl += `      vertex ${vertices[i+1].x} ${vertices[i+1].y} ${vertices[i+1].z}\n`;
        stl += `      vertex ${vertices[i+2].x} ${vertices[i+2].y} ${vertices[i+2].z}\n`;
        stl += '    endloop\n';
        stl += '  endfacet\n';
    }

    stl += 'endsolid model\n';
    return stl;
}

function exportToOBJ(geometry) {
    let obj = '# Converted by 3D Converter\n';

    // Export vertices
    for (let vertex of geometry.vertices) {
        obj += `v ${vertex.x} ${vertex.y} ${vertex.z}\n`;
    }

    // Export faces
    if (geometry.faces) {
        for (let face of geometry.faces) {
            obj += 'f';
            for (let index of face) {
                obj += ` ${index + 1}`;
            }
            obj += '\n';
        }
    } else {
        // Create faces from vertices (triangles)
        for (let i = 1; i <= geometry.vertices.length; i += 3) {
            obj += `f ${i} ${i+1} ${i+2}\n`;
        }
    }

    return obj;
}

function exportToGLTF(geometry) {
    // Simplified GLTF export
    const gltf = {
        asset: { version: "2.0", generator: "3D Converter" },
        scene: 0,
        scenes: [{ nodes: [0] }],
        nodes: [{ mesh: 0 }],
        meshes: [{
            primitives: [{
                attributes: { POSITION: 0 },
                mode: 4
            }]
        }],
        accessors: [{
            bufferView: 0,
            componentType: 5126,
            count: geometry.vertices.length,
            type: "VEC3"
        }],
        bufferViews: [{
            buffer: 0,
            byteLength: geometry.vertices.length * 12
        }],
        buffers: [{}]
    };

    return JSON.stringify(gltf, null, 2);
}

function downloadFile(data, filename, format) {
    let blob;

    if (format === 'glb') {
        blob = new Blob([data], { type: 'application/octet-stream' });
    } else {
        blob = new Blob([data], { type: 'text/plain' });
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// UI Functions
function updateConversionsDisplay() {
    const badge = document.getElementById('conversionsLeft');

    if (isPremium) {
        badge.textContent = 'Premium - Illimité';
        badge.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    } else {
        badge.textContent = `${conversionsLeft} conversion${conversionsLeft > 1 ? 's' : ''} gratuite${conversionsLeft > 1 ? 's' : ''}`;

        if (conversionsLeft <= 2) {
            badge.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        }
    }
}

function showNotification(message, type) {
    // Simple alert for now
    alert(message);
}

// Modal Functions
function openPremiumModal() {
    document.getElementById('premiumModal').classList.remove('hidden');
}

function closePremiumModal() {
    document.getElementById('premiumModal').classList.add('hidden');
}

function openLimitModal() {
    document.getElementById('limitModal').classList.remove('hidden');
}

function closeLimitModal() {
    document.getElementById('limitModal').classList.add('hidden');
}

// Close modals on background click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.add('hidden');
    }
});

// Subscribe button (demo)
document.querySelectorAll('.btn-subscribe').forEach(btn => {
    btn.addEventListener('click', () => {
        // In production, integrate with payment processor (Stripe, PayPal, etc.)
        alert('Redirection vers le paiement...\n\nEn production, intégrez Stripe ou PayPal ici.');

        // Demo: simulate successful subscription
        if (confirm('Mode démo : Activer le compte premium ?')) {
            isPremium = true;
            localStorage.setItem('isPremium', 'true');
            updateConversionsDisplay();
            closePremiumModal();
            closeLimitModal();
            showNotification('Bienvenue Premium ! 🎉', 'success');
        }
    });
});
