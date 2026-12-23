(function () {
    if (typeof THREE === "undefined") return;

    const MODEL_DIRS = ["images/Models/", "models/"];

    function parseMTL(mtlText) {
        const materials = {};
        let current = null;

        mtlText.split(/\r?\n/).forEach(function (rawLine) {
            const line = rawLine.trim();
            if (!line || line.startsWith("#")) return;
            const parts = line.split(/\s+/);
            const key = parts[0];

            if (key === "newmtl") {
                current = parts.slice(1).join(" ");
                materials[current] = { color: [0.627451, 0.627451, 0.627451] };
            } else if (key === "Kd" && current && parts.length >= 4) {
                materials[current].color = [
                    parseFloat(parts[1]),
                    parseFloat(parts[2]),
                    parseFloat(parts[3])
                ];
            }
        });

        return materials;
    }

    function parseOBJ(objText, mtlMap) {
        const positions = [];
        const uvs = [];
        const normals = [];
        const groups = [];
        let currentGroupName = "default";
        let currentMaterial = "Steel_-_Satin";
        let activeGroup = { name: currentGroupName, material: currentMaterial, faces: [] };

        function flushGroup() {
            if (activeGroup.faces.length > 0) {
                groups.push(activeGroup);
            }
        }

        objText.split(/\r?\n/).forEach(function (rawLine) {
            const line = rawLine.trim();
            if (!line || line.startsWith("#") || line.startsWith("mtllib")) return;
            const parts = line.split(/\s+/);
            const token = parts[0];

            if (token === "v" && parts.length >= 4) {
                positions.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
            } else if (token === "vt" && parts.length >= 3) {
                uvs.push([parseFloat(parts[1]), parseFloat(parts[2])]);
            } else if (token === "vn" && parts.length >= 4) {
                normals.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
            } else if (token === "g") {
                flushGroup();
                currentGroupName = parts.slice(1).join(" ") || "group";
                activeGroup = { name: currentGroupName, material: currentMaterial, faces: [] };
            } else if (token === "usemtl") {
                flushGroup();
                currentMaterial = parts.slice(1).join(" ") || "Steel_-_Satin";
                activeGroup = { name: currentGroupName, material: currentMaterial, faces: [] };
            } else if (token === "f" && parts.length >= 4) {
                const verts = parts.slice(1).map(function (spec) {
                    const idx = spec.split("/");
                    return {
                        v: idx[0] ? parseInt(idx[0], 10) : 0,
                        vt: idx[1] ? parseInt(idx[1], 10) : 0,
                        vn: idx[2] ? parseInt(idx[2], 10) : 0
                    };
                });
                for (let i = 1; i < verts.length - 1; i++) {
                    activeGroup.faces.push([verts[0], verts[i], verts[i + 1]]);
                }
            }
        });
        flushGroup();

        function resolveIndex(i, len) {
            return i > 0 ? i - 1 : len + i;
        }

        const root = new THREE.Group();
        const materialsUsed = [];

        groups.forEach(function (grp, index) {
            const triVerts = [];
            const triNormals = [];
            const triUVs = [];
            let allHaveNormals = true;
            let allHaveUVs = true;

            grp.faces.forEach(function (tri) {
                tri.forEach(function (corner) {
                    const vi = resolveIndex(corner.v, positions.length);
                    const p = positions[vi] || [0, 0, 0];
                    triVerts.push(p[0], p[1], p[2]);

                    if (corner.vn) {
                        const ni = resolveIndex(corner.vn, normals.length);
                        const n = normals[ni] || [0, 1, 0];
                        triNormals.push(n[0], n[1], n[2]);
                    } else {
                        allHaveNormals = false;
                    }

                    if (corner.vt) {
                        const ti = resolveIndex(corner.vt, uvs.length);
                        const t = uvs[ti] || [0, 0];
                        triUVs.push(t[0], t[1]);
                    } else {
                        allHaveUVs = false;
                    }
                });
            });

            if (triVerts.length === 0) return;

            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(triVerts, 3));

            if (allHaveNormals && triNormals.length === triVerts.length) {
                geo.setAttribute("normal", new THREE.Float32BufferAttribute(triNormals, 3));
            } else {
                geo.computeVertexNormals();
            }

            if (allHaveUVs && triUVs.length === (triVerts.length / 3) * 2) {
                geo.setAttribute("uv", new THREE.Float32BufferAttribute(triUVs, 2));
            }

            const mtlInfo = mtlMap[grp.material];
            const baseRgb = mtlInfo ? mtlInfo.color : [0.627451, 0.627451, 0.627451];
            const tintShift = ((index % 5) - 2) * 0.03;

            const mat = new THREE.MeshStandardMaterial({
                color: new THREE.Color(
                    Math.min(1, Math.max(0, baseRgb[0] + tintShift)),
                    Math.min(1, Math.max(0, baseRgb[1] + tintShift)),
                    Math.min(1, Math.max(0, baseRgb[2] + tintShift))
                ),
                metalness: 0.72,
                roughness: 0.32,
                side: THREE.DoubleSide,
                wireframe: false
            });
            materialsUsed.push(mat);

            const mesh = new THREE.Mesh(geo, mat);
            mesh.name = grp.name;
            root.add(mesh);
        });

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.2 / maxDim;

        root.scale.setScalar(scale);
        root.position.set(
            -center.x * scale,
            -center.y * scale,
            -center.z * scale
        );

        const wrapper = new THREE.Group();
        wrapper.add(root);

        return { wrapper, materialsUsed, groupCount: groups.length };
    }

    function fetchModelPair(baseName, dirIndex) {
        if (dirIndex >= MODEL_DIRS.length) {
            return Promise.reject(new Error("Not found: " + baseName));
        }

        const dir = MODEL_DIRS[dirIndex];
        const objUrl = dir + encodeURIComponent(baseName + ".obj");
        const mtlUrl = dir + encodeURIComponent(baseName + ".mtl");

        return fetch(objUrl)
            .then(function (r) {
                if (!r.ok) throw new Error("Missing OBJ");
                return r.text();
            })
            .then(function (objText) {
                return fetch(mtlUrl)
                    .then(function (mr) {
                        return mr.ok ? mr.text() : "";
                    })
                    .catch(function () {
                        return "";
                    })
                    .then(function (mtlText) {
                        return { objText: objText, mtlText: mtlText, sourcePath: dir + baseName };
                    });
            })
            .catch(function () {
                return fetchModelPair(baseName, dirIndex + 1);
            });
    }

    function createViewer(containerEl, statusEl, initialRotY) {
        const scene = new THREE.Scene();

        const width = containerEl.clientWidth || 400;
        const height = containerEl.clientHeight || 340;

        const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 100);
        camera.position.set(0, 1.4, 4.2);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        containerEl.innerHTML = "";
        containerEl.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xffffff, 0.85));

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
        keyLight.position.set(4, 6, 5);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0xd4d4d8, 0.8);
        fillLight.position.set(-4, -3, -4);
        scene.add(fillLight);

        const pivot = new THREE.Group();
        pivot.rotation.set(0.35, initialRotY, 0);
        scene.add(pivot);

        let modelMaterials = [];
        let isDragging = false;
        let prevX = 0;
        let prevY = 0;
        let autoRotate = true;

        function setModelObject(parsed, label) {
            while (pivot.children.length > 0) {
                pivot.remove(pivot.children[0]);
            }
            pivot.add(parsed.wrapper);
            modelMaterials = parsed.materialsUsed;
            if (statusEl) {
                statusEl.textContent = label + " (" + parsed.groupCount + " groups)";
            }
        }

        function stopDrag() {
            isDragging = false;
        }

        renderer.domElement.addEventListener("pointerdown", function (e) {
            isDragging = true;
            autoRotate = false;
            prevX = e.clientX;
            prevY = e.clientY;
            if (renderer.domElement.setPointerCapture) {
                renderer.domElement.setPointerCapture(e.pointerId);
            }
        });

        renderer.domElement.addEventListener("pointermove", function (e) {
            if (!isDragging) return;
            const dx = e.clientX - prevX;
            const dy = e.clientY - prevY;
            pivot.rotation.y += dx * 0.012;
            pivot.rotation.x += dy * 0.012;
            prevX = e.clientX;
            prevY = e.clientY;
        });

        renderer.domElement.addEventListener("pointerup", stopDrag);
        renderer.domElement.addEventListener("pointercancel", stopDrag);

        renderer.domElement.addEventListener("wheel", function (e) {
            e.preventDefault();
            camera.position.z = Math.min(9, Math.max(2.0, camera.position.z + e.deltaY * 0.003));
        }, { passive: false });

        function setWireframe(enabled) {
            modelMaterials.forEach(function (mat) {
                mat.wireframe = enabled;
            });
        }

        function resetView() {
            pivot.rotation.set(0.35, initialRotY, 0);
            camera.position.set(0, 1.4, 4.2);
            autoRotate = true;
        }

        function resize() {
            const w = containerEl.clientWidth || 400;
            const h = containerEl.clientHeight || 340;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        }

        window.addEventListener("resize", resize);

        function animate() {
            requestAnimationFrame(animate);
            if (autoRotate && !isDragging) {
                pivot.rotation.y += 0.006;
            }
            renderer.render(scene, camera);
        }
        animate();

        return { setModelObject, setWireframe, resetView };
    }

    const el1 = document.getElementById("viewer-cube1");
    const el2 = document.getElementById("viewer-cube2");
    if (el1 && el2) {
        const status1 = document.getElementById("status-cube1");
        const status2 = document.getElementById("status-cube2");

        const viewers = {
            cube1: createViewer(el1, status1, 0.55),
            cube2: createViewer(el2, status2, -0.55)
        };

        fetchModelPair("Cube 1", 0)
            .then(function (data) {
                const parsed = parseOBJ(data.objText, parseMTL(data.mtlText));
                viewers.cube1.setModelObject(parsed, "Loaded " + data.sourcePath + ".obj");
            })
            .catch(function () {
                if (status1) status1.textContent = "Could not load Cube 1.obj";
            });

        fetchModelPair("Cube 2", 0)
            .catch(function () {
                return fetchModelPair("Cube 1", 0);
            })
            .then(function (data) {
                const parsed = parseOBJ(data.objText, parseMTL(data.mtlText));
                viewers.cube2.setModelObject(parsed, "Loaded " + data.sourcePath + ".obj");
            })
            .catch(function () {
                if (status2) status2.textContent = "Could not load Cube 2.obj";
            });

        let activeCube = "cube1";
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
                viewers.cube1.setWireframe(wireframeOn);
                viewers.cube2.setWireframe(wireframeOn);
            });
        }

        const resetBtn = document.getElementById("reset-view");
        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                viewers[activeCube].resetView();
            });
        }
    }

    // Interactive Cardboard Prototype Gallery Lightbox
    const galleryItems = Array.from(document.querySelectorAll("#cardboard-gallery .gallery-item"));
    const lightbox = document.getElementById("photo-lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const closeBtn = document.getElementById("lightbox-close");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");

    if (galleryItems.length && lightbox && lightboxImg && lightboxCaption) {
        let currentIndex = 0;

        function renderPhoto(index) {
            currentIndex = (index + galleryItems.length) % galleryItems.length;
            const figure = galleryItems[currentIndex];
            const img = figure.querySelector("img");
            const caption = figure.querySelector("figcaption");
            if (!img) return;

            lightboxImg.src = img.getAttribute("src") || "";
            lightboxImg.alt = img.getAttribute("alt") || "";
            const label = caption ? caption.textContent.trim() : "Photo";
            lightboxCaption.textContent = label + " (" + (currentIndex + 1) + " of " + galleryItems.length + ")";
        }

        function openLightbox(index) {
            renderPhoto(index);
            lightbox.hidden = false;
            document.body.style.overflow = "hidden";
        }

        function closeLightbox() {
            lightbox.hidden = true;
            document.body.style.overflow = "";
        }

        galleryItems.forEach(function (item, idx) {
            item.addEventListener("click", function () {
                openLightbox(idx);
            });
        });

        if (prevBtn) {
            prevBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                renderPhoto(currentIndex - 1);
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                renderPhoto(currentIndex + 1);
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener("click", closeLightbox);
        }

        lightbox.addEventListener("click", function (e) {
            if (e.target === lightbox) {
                closeLightbox();
            }
        });

        document.addEventListener("keydown", function (e) {
            if (lightbox.hidden) return;
            if (e.key === "ArrowLeft") renderPhoto(currentIndex - 1);
            if (e.key === "ArrowRight") renderPhoto(currentIndex + 1);
            if (e.key === "Escape") closeLightbox();
        });
    }
})();