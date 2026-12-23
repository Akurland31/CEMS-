(function () {
    if (typeof THREE === "undefined") return;

    function createChassisCube(containerEl, accentHex, initialRotY) {
        const scene = new THREE.Scene();

        const width = containerEl.clientWidth || 400;
        const height = containerEl.clientHeight || 320;

        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
        camera.position.set(0, 1.3, 4.4);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        containerEl.innerHTML = "";
        containerEl.appendChild(renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
        keyLight.position.set(3, 5, 4);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(accentHex, 1.1);
        rimLight.position.set(-4, -2, -3);
        scene.add(rimLight);

        const group = new THREE.Group();

        const shellMat = new THREE.MeshStandardMaterial({
            color: 0x27272a,
            metalness: 0.35,
            roughness: 0.45,
            wireframe: false
        });

        const hoodMat = new THREE.MeshStandardMaterial({
            color: accentHex,
            metalness: 0.25,
            roughness: 0.4,
            wireframe: false
        });

        const lensMat = new THREE.MeshStandardMaterial({
            color: 0x09090b,
            metalness: 0.6,
            roughness: 0.2,
            wireframe: false
        });

        // Main cube body
        const boxGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
        const boxMesh = new THREE.Mesh(boxGeo, shellMat);
        group.add(boxMesh);

        // Front extruding shade hood
        const hoodGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.55, 28, 1, true);
        hoodGeo.rotateX(Math.PI / 2);
        const hoodMesh = new THREE.Mesh(hoodGeo, hoodMat);
        hoodMesh.position.set(0, 0, 1.15);
        group.add(hoodMesh);

        // Inner optic core
        const lensGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.15, 24);
        lensGeo.rotateX(Math.PI / 2);
        const lensMesh = new THREE.Mesh(lensGeo, lensMat);
        lensMesh.position.set(0, 0, 0.93);
        group.add(lensMesh);

        group.rotation.set(0.35, initialRotY, 0);
        scene.add(group);

        let isDragging = false;
        let prevX = 0;
        let prevY = 0;
        let autoRotate = true;

        renderer.domElement.addEventListener("pointerdown", function (e) {
            isDragging = true;
            autoRotate = false;
            prevX = e.clientX;
            prevY = e.clientY;
            renderer.domElement.setPointerCapture(e.pointerId);
        });

        renderer.domElement.addEventListener("pointermove", function (e) {
            if (!isDragging) return;
            const dx = e.clientX - prevX;
            const dy = e.clientY - prevY;
            group.rotation.y += dx * 0.012;
            group.rotation.x += dy * 0.012;
            prevX = e.clientX;
            prevY = e.clientY;
        });

        renderer.domElement.addEventListener("pointerup", function () {
            isDragging = false;
        });

        renderer.domElement.addEventListener("wheel", function (e) {
            e.preventDefault();
            camera.position.z = Math.min(8, Math.max(2.6, camera.position.z + e.deltaY * 0.003));
        }, { passive: false });

        function setWireframe(enabled) {
            [shellMat, hoodMat, lensMat].forEach(function (mat) {
                mat.wireframe = enabled;
            });
        }

        function resetView() {
            group.rotation.set(0.35, initialRotY, 0);
            camera.position.set(0, 1.3, 4.4);
            autoRotate = true;
        }

        function resize() {
            const w = containerEl.clientWidth || 400;
            const h = containerEl.clientHeight || 320;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        }

        window.addEventListener("resize", resize);

        function animate() {
            requestAnimationFrame(animate);
            if (autoRotate && !isDragging) {
                group.rotation.y += 0.006;
            }
            renderer.render(scene, camera);
        }
        animate();

        return { setWireframe, resetView, resize };
    }

    const emitterEl = document.getElementById("viewer-emitter");
    const receiverEl = document.getElementById("viewer-receiver");
    if (!emitterEl || !receiverEl) return;

    const viewers = {
        emitter: createChassisCube(emitterEl, 0xef4444, 0.5),
        receiver: createChassisCube(receiverEl, 0xdc2626, -0.5)
    };

    let activeCube = "emitter";
    let wireframeOn = false;

    const cubeButtons = document.querySelectorAll("[data-cube]");
    const stageCards = document.querySelectorAll("[data-stage]");

    function selectCube(name) {
        activeCube = name;
        cubeButtons.forEach(function (btn) {
            btn.classList.toggle("is-active", btn.getAttribute("data-cube") === name);
        });
        stageCards.forEach(function (card) {
            card.classList.toggle("is-selected", card.getAttribute("data-stage") === name);
        });
    }

    cubeButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
            selectCube(btn.getAttribute("data-cube"));
        });
    });

    stageCards.forEach(function (card) {
        card.addEventListener("click", function () {
            selectCube(card.getAttribute("data-stage"));
        });
    });

    const wireBtn = document.getElementById("toggle-wireframe");
    if (wireBtn) {
        wireBtn.addEventListener("click", function () {
            wireframeOn = !wireframeOn;
            wireBtn.classList.toggle("is-active", wireframeOn);
            viewers.emitter.setWireframe(wireframeOn);
            viewers.receiver.setWireframe(wireframeOn);
        });
    }

    const resetBtn = document.getElementById("reset-view");
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            viewers[activeCube].resetView();
        });
    }
})();