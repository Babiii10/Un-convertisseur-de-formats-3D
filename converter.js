// ============================================
// 3D CONVERTER - Enhanced Version
// ============================================

// Global Variables
let scene, camera, renderer;
let currentModel = null;
let currentFile = null;
let conversionsLeft = parseInt(localStorage.getItem('conversionsLeft') || '5');
let isPremium = localStorage.getItem('isPremium') === 'true';

// Stripe Configuration
const STRIPE_PUBLIC_KEY = 'pk_test_YOUR_KEY_HERE'; // Replace with your Stripe key
const STRIPE_PRICE_ID = 'price_YOUR_PRICE_ID'; // Replace with your Price ID
let stripe = null;

// Initialize Stripe
if (window.Stripe && STRIPE_PUBLIC_KEY.startsWith('pk_')) {
    stripe = Stripe(STRIPE_PUBLIC_KEY);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    updateConversionsDisplay();
    initThreeJS();
});

// ============================================
// EVENT LISTENERS
// ============================================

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

// ============================================
// THREE.JS INITIALIZATION
// ============================================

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

    // Mouse controls for rotation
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

    // Start animation loop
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

// ============================================
// FILE HANDLING
// ============================================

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
        showToast('Format non supporté', 'Veuillez utiliser: STL, OBJ, FBX, GLB ou GLTF', 'error');
        return;
    }

    // Check file size (50MB for free users, 500MB for premium)
    const maxSize = isPremium ? 500 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size > maxSize) {
        const maxSizeMB = isPremium ? '500MB' : '50MB';
        showToast('Fichier trop volumineux', `Taille maximale: ${maxSizeMB}`, 'error');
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

// ============================================
// 3D MODEL LOADING (Enhanced with loaders)
// ============================================

function load3DModel(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    const reader = new FileReader();

    reader.onerror = function() {
        showToast('Erreur de lecture', 'Impossible de lire le fichier', 'error');
    };

    reader.onload = function(e) {
        const data = e.target.result;

        // Remove previous model
        if (currentModel) {
            scene.remove(currentModel);
            currentModel = null;
        }

        try {
            switch (extension) {
                case 'stl':
                    loadSTL(data, file.name);
                    break;
                case 'obj':
                    loadOBJ(data);
                    break;
                case 'glb':
                case 'gltf':
                    loadGLTF(data, extension);
                    break;
                case 'fbx':
                    showToast('Format FBX', 'Support FBX en cours de développement', 'warning');
                    createPlaceholder();
                    break;
                default:
                    createPlaceholder();
            }
        } catch (error) {
            console.error('Error loading model:', error);
            showToast('Erreur de chargement', error.message || 'Impossible de charger le modèle 3D', 'error');
            createPlaceholder();
        }
    };

    // Read file based on format
    if (extension === 'glb') {
        reader.readAsArrayBuffer(file);
    } else {
        reader.readAsText(file);
    }
}

// Enhanced STL Loader (Binary + ASCII support)
function loadSTL(data, filename) {
    try {
        let geometry;

        // Check if binary or ASCII
        if (typeof data === 'string') {
            // ASCII STL
            geometry = parseSTLASCII(data);
        } else {
            // Binary STL
            geometry = parseSTLBinary(data);
        }

        if (!geometry || geometry.attributes.position.count === 0) {
            throw new Error('Le fichier STL est vide ou invalide');
        }

        const material = new THREE.MeshStandardMaterial({
            color: 0x6366f1,
            metalness: 0.3,
            roughness: 0.4,
            flatShading: false
        });

        currentModel = new THREE.Mesh(geometry, material);
        centerAndScaleModel(currentModel);
        scene.add(currentModel);

        showToast('Modèle chargé', `${filename} chargé avec succès`, 'success');
    } catch (error) {
        throw new Error('Erreur lors du parsing STL: ' + error.message);
    }
}

// Parse ASCII STL
function parseSTLASCII(data) {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const normals = [];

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

    if (vertices.length === 0) {
        throw new Error('Aucun vertex trouvé dans le fichier STL');
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.computeBoundingSphere();

    return geometry;
}

// Parse Binary STL (NEW!)
function parseSTLBinary(buffer) {
    const geometry = new THREE.BufferGeometry();
    const dataView = new DataView(buffer);

    // Skip header (80 bytes)
    const triangles = dataView.getUint32(80, true);

    if (triangles === 0) {
        throw new Error('Le fichier STL binaire est vide');
    }

    const vertices = [];
    const normals = [];

    for (let i = 0; i < triangles; i++) {
        const offset = 84 + i * 50;

        // Normal vector (3 floats)
        const nx = dataView.getFloat32(offset, true);
        const ny = dataView.getFloat32(offset + 4, true);
        const nz = dataView.getFloat32(offset + 8, true);

        // 3 vertices (9 floats)
        for (let j = 0; j < 3; j++) {
            const vOffset = offset + 12 + j * 12;
            vertices.push(
                dataView.getFloat32(vOffset, true),
                dataView.getFloat32(vOffset + 4, true),
                dataView.getFloat32(vOffset + 8, true)
            );
            normals.push(nx, ny, nz);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.computeBoundingSphere();

    return geometry;
}

// Enhanced OBJ Loader
function loadOBJ(data) {
    try {
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        const tempVertices = [];
        const normals = [];
        const tempNormals = [];

        const lines = data.split('\n');

        for (let line of lines) {
            line = line.trim();
            const parts = line.split(/\s+/);

            if (parts[0] === 'v') {
                // Vertex
                tempVertices.push([
                    parseFloat(parts[1]),
                    parseFloat(parts[2]),
                    parseFloat(parts[3])
                ]);
            } else if (parts[0] === 'vn') {
                // Normal
                tempNormals.push([
                    parseFloat(parts[1]),
                    parseFloat(parts[2]),
                    parseFloat(parts[3])
                ]);
            } else if (parts[0] === 'f') {
                // Face - support triangles and quads
                const faceVertices = [];
                const faceNormals = [];

                for (let i = 1; i < parts.length; i++) {
                    const indices = parts[i].split('/');
                    const vIndex = parseInt(indices[0]) - 1;
                    const nIndex = indices[2] ? parseInt(indices[2]) - 1 : -1;

                    if (tempVertices[vIndex]) {
                        faceVertices.push(tempVertices[vIndex]);
                        if (nIndex >= 0 && tempNormals[nIndex]) {
                            faceNormals.push(tempNormals[nIndex]);
                        }
                    }
                }

                // Triangulate if quad
                if (faceVertices.length === 4) {
                    // Triangle 1: 0, 1, 2
                    vertices.push(...faceVertices[0], ...faceVertices[1], ...faceVertices[2]);
                    if (faceNormals.length > 0) {
                        normals.push(...faceNormals[0], ...faceNormals[1], ...faceNormals[2]);
                    }
                    // Triangle 2: 0, 2, 3
                    vertices.push(...faceVertices[0], ...faceVertices[2], ...faceVertices[3]);
                    if (faceNormals.length > 0) {
                        normals.push(...faceNormals[0], ...faceNormals[2], ...faceNormals[3]);
                    }
                } else if (faceVertices.length === 3) {
                    vertices.push(...faceVertices[0], ...faceVertices[1], ...faceVertices[2]);
                    if (faceNormals.length > 0) {
                        normals.push(...faceNormals[0], ...faceNormals[1], ...faceNormals[2]);
                    }
                }
            }
        }

        if (vertices.length === 0) {
            throw new Error('Aucune géométrie trouvée dans le fichier OBJ');
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

        if (normals.length > 0) {
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        } else {
            geometry.computeVertexNormals();
        }

        const material = new THREE.MeshStandardMaterial({
            color: 0x6366f1,
            metalness: 0.3,
            roughness: 0.4
        });

        currentModel = new THREE.Mesh(geometry, material);
        centerAndScaleModel(currentModel);
        scene.add(currentModel);

        showToast('Modèle chargé', 'Fichier OBJ chargé avec succès', 'success');
    } catch (error) {
        throw new Error('Erreur lors du parsing OBJ: ' + error.message);
    }
}

// GLTF/GLB Loader
function loadGLTF(data, extension) {
    if (typeof THREE.GLTFLoader === 'undefined') {
        showToast('Loader manquant', 'GLTFLoader non disponible. Utilisation de placeholder.', 'warning');
        createPlaceholder();
        return;
    }

    const loader = new THREE.GLTFLoader();

    if (extension === 'glb') {
        // Binary GLTF
        loader.parse(data, '', (gltf) => {
            currentModel = gltf.scene;
            centerAndScaleModel(currentModel);
            scene.add(currentModel);
            showToast('Modèle chargé', 'Fichier GLB chargé avec succès', 'success');
        }, (error) => {
            console.error('GLTF Error:', error);
            showToast('Erreur GLTF', 'Impossible de charger le fichier GLB', 'error');
            createPlaceholder();
        });
    } else {
        // Text GLTF
        loader.parse(data, '', (gltf) => {
            currentModel = gltf.scene;
            centerAndScaleModel(currentModel);
            scene.add(currentModel);
            showToast('Modèle chargé', 'Fichier GLTF chargé avec succès', 'success');
        }, (error) => {
            console.error('GLTF Error:', error);
            showToast('Erreur GLTF', 'Impossible de charger le fichier GLTF', 'error');
            createPlaceholder();
        });
    }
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
    // Calculate bounding box
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    // Center the model
    model.position.sub(center);

    // Scale to fit in view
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

// ============================================
// CONVERSION FUNCTIONS
// ============================================

function handleConversion() {
    if (!currentFile) {
        showToast('Aucun fichier', 'Veuillez d\'abord sélectionner un fichier', 'error');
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
        showToast('Formats identiques', 'Le format de sortie doit être différent du format d\'entrée', 'warning');
        return;
    }

    // Perform conversion
    convertFile(currentFile, inputFormat, outputFormat);

    // Update conversions count
    if (!isPremium) {
        conversionsLeft--;
        localStorage.setItem('conversionsLeft', conversionsLeft.toString());
        updateConversionsDisplay();

        if (conversionsLeft <= 2) {
            showToast('Conversions limitées', `Plus que ${conversionsLeft} conversion${conversionsLeft > 1 ? 's' : ''} gratuite${conversionsLeft > 1 ? 's' : ''}`, 'warning');
        }
    }
}

function convertFile(file, fromFormat, toFormat) {
    const convertBtn = document.getElementById('convertBtn');
    const originalText = convertBtn.innerHTML;
    convertBtn.innerHTML = '<div class="spinner"></div>';
    convertBtn.disabled = true;

    // Simulate conversion process
    setTimeout(() => {
        const reader = new FileReader();

        reader.onerror = function() {
            showToast('Erreur de lecture', 'Impossible de lire le fichier source', 'error');
            convertBtn.innerHTML = originalText;
            convertBtn.disabled = false;
        };

        reader.onload = function(e) {
            const data = e.target.result;
            let convertedData;

            try {
                // Perform actual conversion
                convertedData = performConversion(data, fromFormat, toFormat);

                // Download converted file
                const newFilename = file.name.replace(`.${fromFormat}`, `.${toFormat}`);
                downloadFile(convertedData, newFilename, toFormat);

                // Show success message
                showToast('Conversion réussie !', `${fromFormat.toUpperCase()} → ${toFormat.toUpperCase()}`, 'success');
            } catch (error) {
                console.error('Conversion error:', error);
                showToast('Erreur de conversion', error.message || 'La conversion a échoué', 'error');
            }

            // Reset button
            convertBtn.innerHTML = originalText;
            convertBtn.disabled = false;
        };

        // Read file based on input format
        if (fromFormat === 'glb') {
            reader.readAsArrayBuffer(file);
        } else {
            reader.readAsText(file);
        }
    }, 1500);
}

function performConversion(data, fromFormat, toFormat) {
    // Parse input format
    let geometry;

    try {
        switch (fromFormat) {
            case 'stl':
                if (typeof data === 'string') {
                    geometry = parseSTLForConversion(data);
                } else {
                    geometry = parseSTLBinaryForConversion(data);
                }
                break;
            case 'obj':
                geometry = parseOBJForConversion(data);
                break;
            case 'glb':
            case 'gltf':
                throw new Error('Conversion depuis GLTF/GLB pas encore supportée');
            default:
                throw new Error(`Format d'entrée non supporté: ${fromFormat}`);
        }
    } catch (error) {
        throw new Error(`Erreur parsing ${fromFormat.toUpperCase()}: ${error.message}`);
    }

    // Export to output format
    try {
        switch (toFormat) {
            case 'stl':
                return exportToSTL(geometry);
            case 'obj':
                return exportToOBJ(geometry);
            case 'gltf':
                return exportToGLTF(geometry);
            case 'glb':
                throw new Error('Export GLB binaire pas encore supporté');
            default:
                throw new Error(`Format de sortie non supporté: ${toFormat}`);
        }
    } catch (error) {
        throw new Error(`Erreur export ${toFormat.toUpperCase()}: ${error.message}`);
    }
}

// Parsing functions for conversion
function parseSTLForConversion(data) {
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

    if (vertices.length === 0) {
        throw new Error('Aucun vertex trouvé');
    }

    return { vertices };
}

function parseSTLBinaryForConversion(buffer) {
    const dataView = new DataView(buffer);
    const triangles = dataView.getUint32(80, true);
    const vertices = [];

    for (let i = 0; i < triangles; i++) {
        const offset = 84 + i * 50;
        for (let j = 0; j < 3; j++) {
            const vOffset = offset + 12 + j * 12;
            vertices.push({
                x: dataView.getFloat32(vOffset, true),
                y: dataView.getFloat32(vOffset + 4, true),
                z: dataView.getFloat32(vOffset + 8, true)
            });
        }
    }

    return { vertices };
}

function parseOBJForConversion(data) {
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

    if (vertices.length === 0) {
        throw new Error('Aucun vertex trouvé');
    }

    return { vertices, faces };
}

// Export functions
function exportToSTL(geometry) {
    let stl = 'solid model\n';

    const vertices = geometry.vertices;
    for (let i = 0; i < vertices.length; i += 3) {
        if (i + 2 >= vertices.length) break;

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
    obj += '# www.3dconverter.com\n\n';

    // Export vertices
    for (let vertex of geometry.vertices) {
        obj += `v ${vertex.x} ${vertex.y} ${vertex.z}\n`;
    }

    obj += '\n';

    // Export faces
    if (geometry.faces && geometry.faces.length > 0) {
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
            if (i + 2 <= geometry.vertices.length) {
                obj += `f ${i} ${i+1} ${i+2}\n`;
            }
        }
    }

    return obj;
}

function exportToGLTF(geometry) {
    // Create vertex buffer
    const positions = [];
    for (let vertex of geometry.vertices) {
        positions.push(vertex.x, vertex.y, vertex.z);
    }

    const positionsArray = new Float32Array(positions);
    const buffer = positionsArray.buffer;
    const base64Buffer = arrayBufferToBase64(buffer);

    const gltf = {
        asset: {
            version: "2.0",
            generator: "3D Converter"
        },
        scene: 0,
        scenes: [{
            nodes: [0]
        }],
        nodes: [{
            mesh: 0
        }],
        meshes: [{
            primitives: [{
                attributes: {
                    POSITION: 0
                },
                mode: 4 // TRIANGLES
            }]
        }],
        accessors: [{
            bufferView: 0,
            componentType: 5126, // FLOAT
            count: geometry.vertices.length,
            type: "VEC3",
            max: calculateMax(geometry.vertices),
            min: calculateMin(geometry.vertices)
        }],
        bufferViews: [{
            buffer: 0,
            byteOffset: 0,
            byteLength: buffer.byteLength,
            target: 34962 // ARRAY_BUFFER
        }],
        buffers: [{
            byteLength: buffer.byteLength,
            uri: `data:application/octet-stream;base64,${base64Buffer}`
        }]
    };

    return JSON.stringify(gltf, null, 2);
}

// Helper functions
function calculateMax(vertices) {
    let max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (let v of vertices) {
        max.x = Math.max(max.x, v.x);
        max.y = Math.max(max.y, v.y);
        max.z = Math.max(max.z, v.z);
    }
    return [max.x, max.y, max.z];
}

function calculateMin(vertices) {
    let min = { x: Infinity, y: Infinity, z: Infinity };
    for (let v of vertices) {
        min.x = Math.min(min.x, v.x);
        min.y = Math.min(min.y, v.y);
        min.z = Math.min(min.z, v.z);
    }
    return [min.x, min.y, min.z];
}

function arrayBufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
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

// ============================================
// UI FUNCTIONS
// ============================================

function updateConversionsDisplay() {
    const badge = document.getElementById('conversionsLeft');

    if (isPremium) {
        badge.textContent = 'Premium - Illimité ✨';
        badge.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    } else {
        badge.textContent = `${conversionsLeft} conversion${conversionsLeft > 1 ? 's' : ''} gratuite${conversionsLeft > 1 ? 's' : ''}`;

        if (conversionsLeft <= 2) {
            badge.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        }
    }
}

// Toast Notification System
function showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '<svg class="toast-icon" fill="#10b981" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>',
        error: '<svg class="toast-icon" fill="#ef4444" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>',
        warning: '<svg class="toast-icon" fill="#f59e0b" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>',
        info: '<svg class="toast-icon" fill="#6366f1" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>'
    };

    toast.innerHTML = `
        ${icons[type] || icons.info}
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;

    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// ============================================
// MODAL FUNCTIONS
// ============================================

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

// ============================================
// STRIPE PAYMENT INTEGRATION
// ============================================

document.querySelectorAll('.btn-subscribe').forEach(btn => {
    btn.addEventListener('click', async () => {
        // Check if Stripe is configured
        if (!stripe || !STRIPE_PUBLIC_KEY.startsWith('pk_')) {
            // Demo mode
            showToast('Mode démo', 'Configuration Stripe requise pour les paiements réels', 'warning');

            if (confirm('Mode démo : Activer le compte premium ?')) {
                isPremium = true;
                conversionsLeft = 999;
                localStorage.setItem('isPremium', 'true');
                localStorage.setItem('conversionsLeft', '999');
                updateConversionsDisplay();
                closePremiumModal();
                closeLimitModal();
                showToast('Premium activé ! 🎉', 'Vous avez maintenant accès à toutes les fonctionnalités', 'success');
            }
            return;
        }

        // Real Stripe integration
        try {
            showToast('Redirection...', 'Redirection vers la page de paiement Stripe', 'info');

            const { error } = await stripe.redirectToCheckout({
                lineItems: [
                    { price: STRIPE_PRICE_ID, quantity: 1 }
                ],
                mode: 'subscription',
                successUrl: window.location.origin + '?session_id={CHECKOUT_SESSION_ID}&success=true',
                cancelUrl: window.location.origin + '?canceled=true',
            });

            if (error) {
                console.error('Stripe error:', error);
                showToast('Erreur de paiement', error.message, 'error');
            }
        } catch (err) {
            console.error('Payment error:', err);
            showToast('Erreur', 'Une erreur est survenue lors du paiement', 'error');
        }
    });
});

// Handle successful payment return
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('success') === 'true') {
    isPremium = true;
    conversionsLeft = 999;
    localStorage.setItem('isPremium', 'true');
    localStorage.setItem('conversionsLeft', '999');
    updateConversionsDisplay();
    showToast('Paiement réussi ! 🎉', 'Bienvenue dans la famille Premium', 'success');

    // Clean URL
    window.history.replaceState({}, document.title, window.location.pathname);
} else if (urlParams.get('canceled') === 'true') {
    showToast('Paiement annulé', 'Vous pouvez réessayer quand vous voulez', 'info');
    window.history.replaceState({}, document.title, window.location.pathname);
}
