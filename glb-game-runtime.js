(() => {
  const allowedModels = new Set([
    "army_soldier_character.glb",
    "abandoned_school.glb",
    "ccity_building_set_1.glb",
    "corvette_stingray.glb",
    "house.glb",
    "low-poly_hk33.glb",
    "maple_lantern_house.glb",
    "maple_tree.glb",
    "marvels_spider-man_2_-_venom_-_rigged.glb",
    "mh-6_little_bird_low_poly.glb",
    "police_dog.glb",
    "terrorist_soldier.glb",
    "the_degtyaryov_machine_gun_dp-27dp-28.glb",
    "umamusume_tracen_academy_school_field.glb"
  ]);
  const maxTextureSize = 2048;
  const targetHeights = {
    "abandoned_school.glb": 15,
    "army_soldier_character.glb": 1.8,
    "ccity_building_set_1.glb": 30,
    "corvette_stingray.glb": 1.6,
    "house.glb": 10,
    "low-poly_hk33.glb": 0.5,
    "maple_lantern_house.glb": 10,
    "maple_tree.glb": 9,
    "marvels_spider-man_2_-_venom_-_rigged.glb": 1.9,
    "mh-6_little_bird_low_poly.glb": 2.2,
    "police_dog.glb": 0.9,
    "terrorist_soldier.glb": 1.8,
    "the_degtyaryov_machine_gun_dp-27dp-28.glb": 0.7,
    "umamusume_tracen_academy_school_field.glb": 18
  };
  const worldPlacements = {
    "abandoned_school.glb": { x: -450, z: 350, yaw: 0 },
    "army_soldier_character.glb": { x: -12, z: 20, yaw: Math.PI },
    "ccity_building_set_1.glb": { x: 420, z: 360, yaw: 0 },
    "corvette_stingray.glb": { x: 18, z: -16, yaw: Math.PI / 2 },
    "house.glb": { x: 160, z: -300, yaw: 0 },
    "low-poly_hk33.glb": { x: -12, z: 24, yaw: Math.PI },
    "maple_lantern_house.glb": { x: 300, z: -340, yaw: 0 },
    "maple_tree.glb": { x: 340, z: -370, yaw: 0 },
    "marvels_spider-man_2_-_venom_-_rigged.glb": { x: 24, z: 48, yaw: Math.PI },
    "mh-6_little_bird_low_poly.glb": { x: 34, y: 8, z: 34, yaw: Math.PI / 4 },
    "police_dog.glb": { x: -8, z: 24, yaw: Math.PI },
    "terrorist_soldier.glb": { x: 10, z: 40, yaw: 0 },
    "the_degtyaryov_machine_gun_dp-27dp-28.glb": { x: -16, z: 27, yaw: Math.PI / 2 },
    "umamusume_tracen_academy_school_field.glb": { x: -340, z: -280, yaw: 0 }
  };
  const worldModels = [
    "ccity_building_set_1.glb",
    "abandoned_school.glb",
    "umamusume_tracen_academy_school_field.glb",
    "maple_lantern_house.glb",
    "maple_tree.glb",
    "house.glb",
    "corvette_stingray.glb",
    "mh-6_little_bird_low_poly.glb",
    "army_soldier_character.glb",
    "police_dog.glb",
    "low-poly_hk33.glb",
    "the_degtyaryov_machine_gun_dp-27dp-28.glb",
    "terrorist_soldier.glb",
    "marvels_spider-man_2_-_venom_-_rigged.glb"
  ];
  let engine = null;
  let activeModel = null;
  let worldAssets = [];
  let loadedWorldFiles = new Set();
  let activeAnimations = [];
  let worldGame = null;
  let worldLoadPromise = null;
  let automaticLoadStarted = false;
  let loading = false;
  let animationLoopStarted = false;
  const normalizeQuality = globalThis.__rtpNormalizeQuality;
  if (typeof normalizeQuality === "function") {
    globalThis.__rtpNormalizeQuality = (quality) => {
      const normalized = normalizeQuality(quality);
      if (!globalThis.__rtpPerformanceMode) return normalized;
      return {
        ...normalized,
        pr: Math.min(window.devicePixelRatio || 1, 2),
        aa: true
      };
    };
  }

  function disposeModels(models) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    const disposed = new Set(models.filter(Boolean));
    activeAnimations = activeAnimations.filter((entry) => !disposed.has(entry));
    for (const model of models) {
      if (!model) continue;
      model.mixer?.stopAllAction();
      model.mixer?.uncacheRoot(model.animatedRoot);
      model.group.parent?.remove(model.group);
      model.group.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        const values = Array.isArray(object.material)
          ? object.material
          : object.material
            ? [object.material]
            : [];
        for (const material of values) {
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value?.isTexture) textures.add(value);
          }
        }
      });
    }
    for (const texture of textures) {
      texture.dispose();
      texture.image?.close?.();
    }
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
  }

  function disposeActiveModel() {
    if (!activeModel) return;
    disposeModels([activeModel]);
    activeModel = null;
  }

  function clearWorldAssets() {
    disposeModels(worldAssets);
    worldAssets = [];
    activeAnimations = [];
    loadedWorldFiles.clear();
    worldGame = null;
  }

  function emitWorldProgress(detail) {
    globalThis.dispatchEvent(new CustomEvent("rtp-glb-world-progress", { detail }));
  }

  async function getThreeRuntime() {
    if (!getThreeRuntime.promise) {
      getThreeRuntime.promise = Promise.all([
        import("./three-runtime/build/three.module.js"),
        import("./three-runtime/examples/jsm/loaders/GLTFLoader.js")
      ]).then(([THREE, { GLTFLoader }]) => {
        engine = {
          Group: THREE.Group,
          Mesh: THREE.Mesh,
          BufferGeometry: THREE.BufferGeometry,
          BufferAttribute: THREE.BufferAttribute,
          MeshStandardMaterial: THREE.MeshStandardMaterial,
          Texture: THREE.Texture,
          Color: THREE.Color,
          SRGBColorSpace: THREE.SRGBColorSpace
        };
        return { THREE, GLTFLoader };
      });
    }
    return getThreeRuntime.promise;
  }

  function componentCount(type) {
    return { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type] || 0;
  }

  function readAccessor(gltf, binary, index) {
    const accessor = gltf.accessors[index];
    if (!accessor || accessor.bufferView === undefined || accessor.sparse) {
      throw new Error(`Unsupported or missing GLB accessor ${index}.`);
    }
    const view = gltf.bufferViews[accessor.bufferView];
    const componentBytes = {
      5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4
    }[accessor.componentType];
    const components = componentCount(accessor.type);
    if (!view || !componentBytes || !components) {
      throw new Error(`Invalid GLB accessor ${index}.`);
    }
    const stride = view.byteStride || componentBytes * components;
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const data = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
    const values = new Float32Array(accessor.count * components);
    const getters = {
      5120: "getInt8", 5121: "getUint8", 5122: "getInt16",
      5123: "getUint16", 5125: "getUint32", 5126: "getFloat32"
    };
    const getter = getters[accessor.componentType];
    const signed = accessor.componentType === 5120 || accessor.componentType === 5122;
    const maxValue = accessor.componentType === 5120 ? 127
      : accessor.componentType === 5122 ? 32767
        : accessor.componentType === 5121 ? 255
          : accessor.componentType === 5123 ? 65535
            : 4294967295;

    for (let row = 0; row < accessor.count; row++) {
      for (let column = 0; column < components; column++) {
        const offset = start + row * stride + column * componentBytes;
        let value = data[getter](offset, true);
        if (accessor.normalized && accessor.componentType !== 5126) {
          value = signed ? Math.max(value / maxValue, -1) : value / maxValue;
        }
        values[row * components + column] = value;
      }
    }
    return { values, count: accessor.count, components };
  }

  function identityMatrix() {
    return new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function multiplyMatrices(a, b) {
    const result = new Float64Array(16);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 4; row++) {
        for (let k = 0; k < 4; k++) {
          result[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k];
        }
      }
    }
    return result;
  }

  function nodeMatrix(node) {
    if (node.matrix) return new Float64Array(node.matrix);
    const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
    const [sx, sy, sz] = node.scale || [1, 1, 1];
    const [tx, ty, tz] = node.translation || [0, 0, 0];
    const xx = x * x, yy = y * y, zz = z * z;
    const xy = x * y, xz = x * z, yz = y * z;
    const wx = w * x, wy = w * y, wz = w * z;
    return new Float64Array([
      (1 - 2 * (yy + zz)) * sx, (2 * (xy + wz)) * sx, (2 * (xz - wy)) * sx, 0,
      (2 * (xy - wz)) * sy, (1 - 2 * (xx + zz)) * sy, (2 * (yz + wx)) * sy, 0,
      (2 * (xz + wy)) * sz, (2 * (yz - wx)) * sz, (1 - 2 * (xx + yy)) * sz, 0,
      tx, ty, tz, 1
    ]);
  }

  function transformPoint(matrix, x, y, z) {
    const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15] || 1;
    return [
      (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / w,
      (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / w,
      (matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]) / w
    ];
  }

  function transformNormal(matrix, x, y, z) {
    const a = matrix[0], b = matrix[4], c = matrix[8];
    const d = matrix[1], e = matrix[5], f = matrix[9];
    const g = matrix[2], h = matrix[6], i = matrix[10];
    let nx = (e * i - f * h) * x + (f * g - d * i) * y + (d * h - e * g) * z;
    let ny = (c * h - b * i) * x + (a * i - c * g) * y + (b * g - a * h) * z;
    let nz = (b * f - c * e) * x + (c * d - a * f) * y + (a * e - b * d) * z;
    const determinant = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (determinant < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const length = Math.hypot(nx, ny, nz) || 1;
    return [nx / length, ny / length, nz / length];
  }

  async function loadGlb(filename) {
    const response = await fetch(`./${encodeURIComponent(filename)}`);
    if (!response.ok) throw new Error(`Could not read ${filename} (HTTP ${response.status}).`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2) {
      throw new Error(`${filename} is not a supported GLB 2.0 file.`);
    }

    let offset = 12;
    let gltf;
    let binary;
    while (offset + 8 <= bytes.length) {
      const chunkLength = header.getUint32(offset, true);
      const chunkType = header.getUint32(offset + 4, true);
      const start = offset + 8;
      if (start + chunkLength > bytes.length) throw new Error(`${filename} contains a damaged GLB chunk.`);
      if (chunkType === 0x4e4f534a) {
        gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(start, start + chunkLength)).replace(/\0+$/, "").trim());
      } else if (chunkType === 0x004e4942) {
        binary = bytes.subarray(start, start + chunkLength);
      }
      offset = start + chunkLength;
    }
    if (!gltf || !binary) throw new Error(`${filename} is missing its GLB data.`);
    return { gltf, binary };
  }

  async function loadTexture(gltf, binary, textureIndex) {
    const textureInfo = gltf.textures[textureIndex];
    const image = gltf.images[textureInfo.extensions?.KHR_texture_basisu?.source ?? textureInfo.source];
    if (!image) throw new Error(`GLB texture ${textureIndex} has no image.`);

    let blob;
    if (image.bufferView !== undefined) {
      const view = gltf.bufferViews[image.bufferView];
      const start = view.byteOffset || 0;
      blob = new Blob([binary.subarray(start, start + view.byteLength)], { type: image.mimeType || "image/png" });
    } else if (image.uri) {
      const imageResponse = await fetch(image.uri);
      if (!imageResponse.ok) throw new Error(`Could not read GLB texture ${image.uri}.`);
      blob = await imageResponse.blob();
    } else {
      throw new Error(`GLB texture ${textureIndex} has no image data.`);
    }

    let bitmap = await createImageBitmap(blob);
    if (Math.max(bitmap.width, bitmap.height) > maxTextureSize) {
      const scale = maxTextureSize / Math.max(bitmap.width, bitmap.height);
      const resized = await createImageBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, {
        resizeWidth: Math.max(1, Math.round(bitmap.width * scale)),
        resizeHeight: Math.max(1, Math.round(bitmap.height * scale)),
        resizeQuality: "high"
      });
      bitmap.close();
      bitmap = resized;
    }

    const result = new engine.Texture(bitmap);
    result.flipY = false;
    result.colorSpace = engine.SRGBColorSpace;
    result.anisotropy = 4;
    result.needsUpdate = true;
    const sampler = gltf.samplers?.[textureInfo.sampler] || {};
    result.wrapS = sampler.wrapS === 10497 ? 1000 : sampler.wrapS === 33648 ? 1002 : 1001;
    result.wrapT = sampler.wrapT === 10497 ? 1000 : sampler.wrapT === 33648 ? 1002 : 1001;
    return result;
  }

  async function loadMaterials(gltf, binary) {
    const materials = [];
    const textureCache = new Map();
    for (const source of gltf.materials || []) {
      const pbr = source.pbrMetallicRoughness || {};
      const specGloss = source.extensions?.KHR_materials_pbrSpecularGlossiness;
      const colorFactor = pbr.baseColorFactor || specGloss?.diffuseFactor || [1, 1, 1, 1];
      const textureInfo = pbr.baseColorTexture || specGloss?.diffuseTexture;
      let map = null;
      if (textureInfo) {
        if (!textureCache.has(textureInfo.index)) {
          textureCache.set(textureInfo.index, loadTexture(gltf, binary, textureInfo.index));
        }
        map = await textureCache.get(textureInfo.index);
      }
      const emissive = source.emissiveFactor || [0, 0, 0];
      materials.push(new engine.MeshStandardMaterial({
        color: new engine.Color(colorFactor[0], colorFactor[1], colorFactor[2]),
        map,
        emissive: new engine.Color(emissive[0], emissive[1], emissive[2]),
        metalness: pbr.metallicFactor ?? 1,
        roughness: pbr.roughnessFactor ?? 1,
        opacity: colorFactor[3] ?? 1,
        transparent: source.alphaMode === "BLEND" || (colorFactor[3] ?? 1) < 1,
        alphaTest: source.alphaMode === "MASK" ? (source.alphaCutoff ?? 0.5) : 0,
        side: source.doubleSided ? 2 : 0
      }));
    }
    materials.push(new engine.MeshStandardMaterial({ color: new engine.Color(0.7, 0.7, 0.7) }));
    return materials;
  }

  function getSceneNodes(gltf) {
    const scene = gltf.scenes?.[gltf.scene ?? 0];
    if (scene?.nodes) return scene.nodes;
    const childNodes = new Set((gltf.nodes || []).flatMap((node) => node.children || []));
    return (gltf.nodes || []).map((_, index) => index).filter((index) => !childNodes.has(index));
  }

  async function buildModel(filename, scene, engineInstance, placement) {
    const { gltf, binary } = await loadGlb(filename);
    const materials = await loadMaterials(gltf, binary);
    const nodeWorld = new Map();
    const visited = new Set();
    const roots = getSceneNodes(gltf);

    function visitNode(index, parentMatrix) {
      if (visited.has(index)) return;
      visited.add(index);
      const node = gltf.nodes[index];
      const worldMatrix = multiplyMatrices(parentMatrix, nodeMatrix(node));
      nodeWorld.set(index, worldMatrix);
      for (const child of node.children || []) visitNode(child, worldMatrix);
    }
    for (const rootIndex of roots) visitNode(rootIndex, identityMatrix());

    const skinMatrices = new Map();
    for (const nodeIndex of visited) {
      const node = gltf.nodes[nodeIndex];
      if (node.skin === undefined || skinMatrices.has(node.skin)) continue;
      const skin = gltf.skins[node.skin];
      const inverseBind = skin.inverseBindMatrices === undefined
        ? null
        : readAccessor(gltf, binary, skin.inverseBindMatrices).values;
      skinMatrices.set(node.skin, skin.joints.map((joint, index) => {
        const inverse = inverseBind
          ? inverseBind.subarray(index * 16, index * 16 + 16)
          : identityMatrix();
        return multiplyMatrices(nodeWorld.get(joint) || identityMatrix(), inverse);
      }));
    }

    const batches = new Map();
    const bounds = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
    for (const nodeIndex of visited) {
      const node = gltf.nodes[nodeIndex];
      if (node.mesh === undefined) continue;
      const mesh = gltf.meshes[node.mesh];
      for (const primitive of mesh.primitives || []) {
        if ((primitive.mode ?? 4) !== 4) continue;
        const attributes = primitive.attributes || {};
        const positionAccessor = attributes.POSITION;
        if (positionAccessor === undefined) continue;
        const sourcePositions = readAccessor(gltf, binary, positionAccessor);
        const sourceNormals = attributes.NORMAL === undefined ? null : readAccessor(gltf, binary, attributes.NORMAL);
        const sourceUv = attributes.TEXCOORD_0 === undefined ? null : readAccessor(gltf, binary, attributes.TEXCOORD_0);
        const sourceColors = attributes.COLOR_0 === undefined ? null : readAccessor(gltf, binary, attributes.COLOR_0);
        const sourceJoints = attributes.JOINTS_0 === undefined ? null : readAccessor(gltf, binary, attributes.JOINTS_0);
        const sourceWeights = attributes.WEIGHTS_0 === undefined ? null : readAccessor(gltf, binary, attributes.WEIGHTS_0);
        const skin = node.skin === undefined ? null : skinMatrices.get(node.skin);
        const worldMatrix = nodeWorld.get(nodeIndex) || identityMatrix();
        const positions = new Float32Array(sourcePositions.count * 3);
        const normals = sourceNormals ? new Float32Array(sourcePositions.count * 3) : null;

        for (let vertex = 0; vertex < sourcePositions.count; vertex++) {
          const base = vertex * 3;
          const x = sourcePositions.values[base];
          const y = sourcePositions.values[base + 1];
          const z = sourcePositions.values[base + 2];
          let point = [0, 0, 0];
          let normal = [0, 0, 0];
          let weightTotal = 0;
          if (skin && sourceJoints && sourceWeights) {
            for (let influence = 0; influence < 4; influence++) {
              const weight = sourceWeights.values[vertex * sourceWeights.components + influence];
              const jointIndex = sourceJoints.values[vertex * sourceJoints.components + influence];
              const matrix = skin[jointIndex];
              if (!matrix || weight <= 0) continue;
              const transformed = transformPoint(matrix, x, y, z);
              point[0] += transformed[0] * weight;
              point[1] += transformed[1] * weight;
              point[2] += transformed[2] * weight;
              if (sourceNormals) {
                const transformedNormal = transformNormal(
                  matrix,
                  sourceNormals.values[base],
                  sourceNormals.values[base + 1],
                  sourceNormals.values[base + 2]
                );
                normal[0] += transformedNormal[0] * weight;
                normal[1] += transformedNormal[1] * weight;
                normal[2] += transformedNormal[2] * weight;
              }
              weightTotal += weight;
            }
          }
          if (!weightTotal) {
            point = transformPoint(worldMatrix, x, y, z);
            if (sourceNormals) {
              normal = transformNormal(
                worldMatrix,
                sourceNormals.values[base],
                sourceNormals.values[base + 1],
                sourceNormals.values[base + 2]
              );
            }
          } else if (Math.abs(weightTotal - 1) > 0.0001) {
            point = point.map((value) => value / weightTotal);
            normal = normal.map((value) => value / weightTotal);
          }
          positions.set(point, base);
          if (normals) normals.set(normal, base);
          bounds.minX = Math.min(bounds.minX, point[0]);
          bounds.minY = Math.min(bounds.minY, point[1]);
          bounds.minZ = Math.min(bounds.minZ, point[2]);
          bounds.maxX = Math.max(bounds.maxX, point[0]);
          bounds.maxY = Math.max(bounds.maxY, point[1]);
          bounds.maxZ = Math.max(bounds.maxZ, point[2]);
        }

        let indices;
        if (primitive.indices === undefined) {
          indices = new Uint32Array(sourcePositions.count);
          for (let index = 0; index < indices.length; index++) indices[index] = index;
        } else {
          indices = Uint32Array.from(readAccessor(gltf, binary, primitive.indices).values);
        }
        const uv = sourceUv ? sourceUv.values : null;
        const materialIndex = primitive.material ?? gltf.materials?.length ?? 0;
        if (!batches.has(materialIndex)) batches.set(materialIndex, []);
        batches.get(materialIndex).push({ positions, normals, uv, colors: sourceColors, indices, count: sourcePositions.count });
      }
    }

    if (!Number.isFinite(bounds.minY)) throw new Error(`${filename} contains no triangle meshes.`);
    const height = Math.max(0.001, bounds.maxY - bounds.minY);
    const scale = targetHeights[filename] / height;
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerZ = (bounds.minZ + bounds.maxZ) / 2;
    const root = new engine.Group();
    root.name = filename;

    for (const [materialIndex, parts] of batches) {
      const vertexCount = parts.reduce((sum, part) => sum + part.count, 0);
      const indexCount = parts.reduce((sum, part) => sum + part.indices.length, 0);
      const positions = new Float32Array(vertexCount * 3);
      const normals = new Float32Array(vertexCount * 3);
      const uv = new Float32Array(vertexCount * 2);
      const hasColors = parts.some((part) => part.colors);
      const colors = hasColors ? new Float32Array(vertexCount * 4) : null;
      const indices = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
      let vertexOffset = 0;
      let indexOffset = 0;
      let hasNormals = true;

      for (const part of parts) {
        for (let index = 0; index < part.count; index++) {
          const base = index * 3;
          positions[(vertexOffset + index) * 3] = (part.positions[base] - centerX) * scale;
          positions[(vertexOffset + index) * 3 + 1] = (part.positions[base + 1] - bounds.minY) * scale;
          positions[(vertexOffset + index) * 3 + 2] = (part.positions[base + 2] - centerZ) * scale;
          if (part.normals) normals.set(part.normals.subarray(base, base + 3), (vertexOffset + index) * 3);
          else hasNormals = false;
          if (part.uv) uv.set(part.uv.subarray(index * 2, index * 2 + 2), (vertexOffset + index) * 2);
          if (colors) {
            const colorIndex = (vertexOffset + index) * 4;
            if (part.colors) {
              const sourceIndex = index * part.colors.components;
              colors[colorIndex] = part.colors.values[sourceIndex];
              colors[colorIndex + 1] = part.colors.values[sourceIndex + 1];
              colors[colorIndex + 2] = part.colors.values[sourceIndex + 2];
              colors[colorIndex + 3] = part.colors.components === 4 ? part.colors.values[sourceIndex + 3] : 1;
            } else {
              colors[colorIndex] = 1;
              colors[colorIndex + 1] = 1;
              colors[colorIndex + 2] = 1;
              colors[colorIndex + 3] = 1;
            }
          }
        }
        for (let index = 0; index < part.indices.length; index++) {
          indices[indexOffset + index] = part.indices[index] + vertexOffset;
        }
        vertexOffset += part.count;
        indexOffset += part.indices.length;
      }

      const geometry = new engine.BufferGeometry();
      geometry.setAttribute("position", new engine.BufferAttribute(positions, 3));
      if (hasNormals) geometry.setAttribute("normal", new engine.BufferAttribute(normals, 3));
      else geometry.computeVertexNormals();
      geometry.setAttribute("uv", new engine.BufferAttribute(uv, 2));
      const material = materials[materialIndex] || materials[materials.length - 1];
      if (colors) {
        geometry.setAttribute("color", new engine.BufferAttribute(colors, 4));
        material.vertexColors = true;
        material.needsUpdate = true;
      }
      geometry.setIndex(new engine.BufferAttribute(indices, 1));
      geometry.computeBoundingSphere();

      const object = new engine.Mesh(geometry, material);
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = true;
      root.add(object);
    }

    const yaw = Number.isFinite(engineInstance.camYaw) ? engineInstance.camYaw : 0;
    const defaultPosition = {
      x: engineInstance.px + Math.sin(yaw) * 10 + Math.cos(yaw) * 4,
      y: Number.isFinite(engineInstance.py) ? engineInstance.py : 0,
      z: engineInstance.pz + Math.cos(yaw) * 10 - Math.sin(yaw) * 4,
      yaw: 0
    };
    const point = placement || defaultPosition;
    root.position.set(point.x, point.y || 0, point.z);
    root.rotation.y = point.yaw || 0;
    scene.add(root);
    return { group: root, filename };
  }

  function resizeLoadedTextures(root) {
    const seen = new Set();
    root.traverse((object) => {
      const materials = Array.isArray(object.material)
        ? object.material
        : object.material
          ? [object.material]
          : [];
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (!value?.isTexture || seen.has(value)) continue;
          seen.add(value);
          const image = value.image;
          if (image?.width > maxTextureSize || image?.height > maxTextureSize) {
            const scale = maxTextureSize / Math.max(image.width, image.height);
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            value.image = canvas;
            value.needsUpdate = true;
            image.close?.();
          }
          value.anisotropy = 4;
        }
      }
      if (object.isMesh) {
        object.castShadow = false;
        object.receiveShadow = false;
      }
    });
  }

  function playClip(entry, clipName) {
    const clip = entry.gltf.animations.find((animation) => animation.name === clipName);
    if (!clip) return false;
    const action = entry.mixer.clipAction(clip);
    action.reset();
    action.setLoop(entry.THREE.LoopRepeat, Infinity);
    action.fadeIn(0.35);
    action.play();
    if (entry.action && entry.action !== action) entry.action.fadeOut(0.35);
    entry.action = action;
    entry.clip = clip;
    return true;
  }

  function findNamedObject(root, sourceName) {
    const normalize = (name) => name.replace(/[^a-z0-9]/gi, "").toLowerCase();
    const target = normalize(sourceName);
    let result = null;
    root.traverse((object) => {
      if (!result && object.name && normalize(object.name) === target) result = object;
    });
    return result;
  }

  function createSoldierBurst(entry) {
    const specifications = [
      ["mott_var01:Spine1_03", [1, 0, 0], 0.025],
      ["mott_var01:RightShoulder_032", [1, 0, 0], 0.07],
      ["mott_var01:RightArm_033", [1, 0, 0], 0.11],
      ["mott_var01:RightForeArm_034", [1, 0, 0], -0.09],
      ["mott_var01:LeftShoulder_08", [1, 0, 0], 0.05],
      ["mott_var01:LeftArm_09", [1, 0, 0], 0.08],
      ["mott_var01:LeftForeArm_010", [1, 0, 0], -0.06]
    ];
    const times = [0, 0.07, 0.15, 0.25, 0.33, 0.43, 2.8];
    const recoil = [0, 1, 0.2, 1, 0.2, 0, 0];
    const tracks = [];
    for (const [name, axis, magnitude] of specifications) {
      const bone = findNamedObject(entry.animatedRoot, name);
      if (!bone) continue;
      const base = bone.quaternion.clone();
      const values = [];
      for (const amount of recoil) {
        const offset = new entry.THREE.Quaternion()
          .setFromAxisAngle(new entry.THREE.Vector3(...axis), magnitude * amount);
        values.push(...base.clone().multiply(offset).toArray());
      }
      tracks.push(new entry.THREE.QuaternionKeyframeTrack(
        `${bone.name}.quaternion`,
        times,
        values
      ));
    }
    if (!tracks.length) throw new Error("The soldier rig is missing the arm bones required for its firing motion.");
    const clip = new entry.THREE.AnimationClip("Procedural rifle burst", 2.8, tracks);
    entry.mixer.clipAction(clip).setLoop(entry.THREE.LoopRepeat, Infinity).play();
    entry.fireCycleStart = performance.now();
  }

  async function buildAnimatedModel(filename, scene, engineInstance, placement) {
    const { THREE, GLTFLoader } = await getThreeRuntime();
    const loader = new GLTFLoader();
    const url = new URL(filename, document.baseURI).href;
    const gltf = await loader.loadAsync(url);
    const model = gltf.scene;
    if (!model) throw new Error(`${filename} does not contain a scene.`);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) {
      throw new Error(`${filename} has invalid model dimensions.`);
    }

    const scale = targetHeights[filename] / size.y;
    const center = bounds.getCenter(new THREE.Vector3());
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    resizeLoadedTextures(model);

    const yaw = Number.isFinite(engineInstance.camYaw) ? engineInstance.camYaw : 0;
    const defaultPosition = {
      x: engineInstance.px + Math.sin(yaw) * 10 + Math.cos(yaw) * 4,
      y: Number.isFinite(engineInstance.py) ? engineInstance.py : 0,
      z: engineInstance.pz + Math.cos(yaw) * 10 - Math.sin(yaw) * 4,
      yaw: 0
    };
    const point = placement || defaultPosition;
    const group = new THREE.Group();
    group.name = filename;
    group.position.set(point.x, point.y || 0, point.z);
    group.rotation.y = point.yaw || 0;
    group.add(model);

    const entry = { group, filename, gltf, THREE, animatedRoot: model, mixer: null };
    if (filename === "army_soldier_character.glb") {
      entry.mixer = new THREE.AnimationMixer(model);
      createSoldierBurst(entry);
    } else if (gltf.animations.length) {
      entry.mixer = new THREE.AnimationMixer(model);
      if (filename === "police_dog.glb") {
        const idle = gltf.animations.find((animation) => animation.name.toLowerCase().includes("idle"));
        entry.dogPhases = [
          { name: "Dog Walk 1_55", duration: 8000 },
          { name: "Dog run 1_18", duration: 3500 },
          { name: "Dog Bark 0_52", duration: 2200 },
          { name: idle?.name, duration: 4000 }
        ].filter((phase) => phase.name);
        entry.dogPhaseIndex = 0;
        entry.nextDogPhase = performance.now() + entry.dogPhases[0].duration;
        playClip(entry, entry.dogPhases[0].name);
        entry.homeX = point.x;
        entry.homeZ = point.z;
      } else {
        playClip(entry, gltf.animations[0].name);
      }
    }
    if (filename === "mh-6_little_bird_low_poly.glb") {
      entry.homeY = point.y || 0;
      entry.rotorlessHelicopter = true;
    }
    if (filename === "marvels_spider-man_2_-_venom_-_rigged.glb") {
      entry.breathing = true;
    }
    if (entry.mixer || entry.rotorlessHelicopter || entry.breathing) activeAnimations.push(entry);
    scene.add(group);
    return entry;
  }

  function startAnimationLoop() {
    if (animationLoopStarted) return;
    animationLoopStarted = true;
    let previousTime = performance.now();
    function animate(now) {
      const delta = Math.min(0.1, Math.max(0, (now - previousTime) / 1000));
      previousTime = now;
      for (const entry of activeAnimations) {
        if (entry.mixer) entry.mixer.update(delta);
        if (entry.dogPhases) {
          if (now >= entry.nextDogPhase) {
            entry.dogPhaseIndex = (entry.dogPhaseIndex + 1) % entry.dogPhases.length;
            const phase = entry.dogPhases[entry.dogPhaseIndex];
            playClip(entry, phase.name);
            entry.nextDogPhase = now + phase.duration;
          }
          const phase = entry.dogPhases[entry.dogPhaseIndex];
          const moving = phase.name !== "Dog Bark 0_52" && !phase.name.toLowerCase().includes("idle");
          if (moving) {
            const speed = phase.name === "Dog run 1_18" ? 0.00042 : 0.00017;
            const angle = now * speed;
            entry.group.position.x = entry.homeX + Math.sin(angle) * 4;
            entry.group.position.z = entry.homeZ + Math.cos(angle) * 4;
            entry.group.rotation.y = angle + Math.PI;
          }
        }
        if (entry.rotorlessHelicopter) {
          entry.group.position.y = entry.homeY + 0.2 + Math.sin(now * 0.0012) * 0.3;
          entry.group.rotation.y += delta * 0.08;
        }
        if (entry.breathing) {
          entry.group.scale.y = 1 + Math.sin(now * 0.0015) * 0.008;
        }
        if (entry.fireFlash) {
          const cycle = (now - entry.fireCycleStart) % 2800;
          entry.fireFlash.visible = cycle < 0.07 * 1000
            || (cycle >= 0.25 * 1000 && cycle < 0.33 * 1000)
            || (cycle >= 0.43 * 1000 && cycle < 0.5 * 1000);
        }
      }
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  function installNightLighting(game, THREE) {
    const gameEngine = game.engine;
    if (gameEngine.__rtpNightLighting) return;
    const city = gameEngine.city;
    let pointLightTemplate = null;
    game.scene.traverse((object) => {
      if (!pointLightTemplate && object.isPointLight) pointLightTemplate = object;
    });
    if (!pointLightTemplate) {
      throw new Error("The game's point-light template could not be found.");
    }
    const lampMesh = city?.group?.children.find((object) =>
      object.isInstancedMesh && object.material === city.lampMat
    );
    if (!lampMesh?.instanceMatrix?.array) {
      throw new Error("The city street-lamp instances could not be found.");
    }

    const matrix = lampMesh.instanceMatrix.array;
    const lampPositions = [];
    for (let index = 0; index < lampMesh.count; index++) {
      const offset = index * 16;
      lampPositions.push({
        x: matrix[offset + 12],
        y: matrix[offset + 13],
        z: matrix[offset + 14]
      });
    }

    function createPointLight(color, distance) {
      const light = pointLightTemplate.clone();
      light.color.set(color);
      light.intensity = 0;
      light.distance = distance;
      light.decay = 2;
      light.castShadow = false;
      light.visible = false;
      return light;
    }

    const streetLights = Array.from({ length: 10 }, () => {
      const light = createPointLight(0xffd9a3, 20);
      light.name = "rtp-streetlight-fill";
      light.castShadow = false;
      light.visible = false;
      city.group.add(light);
      return light;
    });
    const records = new Map();
    const headGeometry = new THREE.BoxGeometry(0.3, 0.14, 0.08);
    const tailGeometry = new THREE.BoxGeometry(0.28, 0.14, 0.08);
    const headMaterial = new THREE.MeshBasicMaterial({ color: 0xffe5ad, toneMapped: false });
    const tailMaterial = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
    let closestLamps = [];
    let activeTraffic = new Set();
    let lastSelection = -Infinity;
    let lastX = Infinity;
    let lastZ = Infinity;
    let lastActiveGroup = null;

    function addVehicleLights(vehicle, traffic) {
      const model = vehicle?.vm;
      const group = model?.group;
      if (!group?.isObject3D) return;
      if (records.has(group)) return;

      const spec = model.spec || {};
      const length = Number.isFinite(spec.len) ? spec.len : 4.5;
      const width = Number.isFinite(spec.wid) ? spec.wid : 1.9;
      const frontY = vehicle.type === "bus" ? 2.8
        : vehicle.type === "truck" || vehicle.type === "firetruck" ? 1.8
          : 0.8;
      const existingLamps = [];
      group.traverse((object) => {
        if (!object.isMesh || !object.material) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (!material.emissive || !material.emissiveIntensity) continue;
          if (object.position.z > length * 0.35) {
            existingLamps.push({ material, intensity: material.emissiveIntensity });
          } else if (object.position.z < -length * 0.35) {
            existingLamps.push({ material, intensity: material.emissiveIntensity });
          }
        }
      });

      const lenses = [];
      if (!existingLamps.length && vehicle.type !== "helicopter") {
        for (const side of [-1, 1]) {
          const head = new THREE.Mesh(headGeometry, headMaterial);
          head.position.set(side * width * 0.32, frontY, length / 2 + 0.03);
          head.visible = false;
          group.add(head);
          lenses.push(head);
          const tail = new THREE.Mesh(tailGeometry, tailMaterial);
          tail.position.set(side * width * 0.32, frontY, -length / 2 - 0.03);
          tail.visible = false;
          group.add(tail);
          lenses.push(tail);
        }
      }

      const spots = [];
      if (vehicle.type !== "helicopter") {
        for (const side of [-1, 1]) {
          const light = createPointLight(0xffe8bf, 36);
          light.name = "rtp-vehicle-headlight";
          light.position.set(side * width * 0.32, frontY, length * 0.48);
          group.add(light);
          spots.push(light);
        }
      }

      const record = { group, vehicle, traffic, existingLamps, lenses, spots };
      records.set(group, record);
    }

    function refreshVehicles() {
      for (const vehicle of gameEngine.vehicles || []) addVehicleLights(vehicle, false);
      for (const vehicle of gameEngine.cars || []) addVehicleLights(vehicle, true);
    }

    function update(now) {
      if (globalThis.__rtpGame?.engine !== gameEngine) return;
      refreshVehicles();
      const night = Math.max(0, Math.min(1, (city.lampMat.emissiveIntensity || 0) / 2.2));
      const outdoors = !gameEngine.inside;
      const x = Number.isFinite(gameEngine.px) ? gameEngine.px : 0;
      const z = Number.isFinite(gameEngine.pz) ? gameEngine.pz : 0;
      const activeGroup = gameEngine.vehicle?.vm?.group
        || gameEngine.vehicle?.group
        || (gameEngine.vehicle?.isObject3D ? gameEngine.vehicle : null);
      if (now - lastSelection > 500
        || (x - lastX) ** 2 + (z - lastZ) ** 2 > 36
        || activeGroup !== lastActiveGroup) {
        closestLamps = lampPositions
          .map((position) => ({ position, distance: (position.x - x) ** 2 + (position.z - z) ** 2 }))
          .filter((item) => item.distance < 72 ** 2)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, streetLights.length);
        const nearTraffic = [...records.values()]
          .filter((record) => record.traffic)
          .map((record) => ({
            group: record.group,
            distance: (record.group.position.x - x) ** 2 + (record.group.position.z - z) ** 2
          }))
          .filter((record) => record.distance < 80 ** 2)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 2);
        activeTraffic = new Set(nearTraffic.map((record) => record.group));
        lastSelection = now;
        lastX = x;
        lastZ = z;
        lastActiveGroup = activeGroup;
      }
      for (let index = 0; index < streetLights.length; index++) {
        const light = streetLights[index];
        const nearest = closestLamps[index];
        if (!nearest) {
          light.visible = false;
          continue;
        }
        const position = nearest.position;
        light.position.set(position.x, Math.max(4.5, position.y - 0.8), position.z);
        light.intensity = night * 100;
        light.visible = outdoors && night > 0.015;
      }

      for (const record of records.values()) {
        const enabled = outdoors && night > 0.015;
        for (const item of record.existingLamps) {
          item.material.emissiveIntensity = item.intensity * night;
        }
        for (const lens of record.lenses) lens.visible = enabled;
        const beamEnabled = enabled && (record.group === activeGroup || activeTraffic.has(record.group));
        for (const light of record.spots) {
          light.visible = beamEnabled;
          light.intensity = beamEnabled ? night * 180 : 0;
        }
      }
      gameEngine.__rtpNightLighting.nightFactor = night;
      gameEngine.__rtpNightLighting.activeStreetLights = streetLights.filter((light) => light.visible).length;
      gameEngine.__rtpNightLighting.activeVehicleBeams = [...records.values()]
        .filter((record) => record.spots.some((light) => light.visible)).length;
      requestAnimationFrame(update);
    }

    gameEngine.__rtpNightLighting = { streetLights, records, nightFactor: 0, activeStreetLights: 0, activeVehicleBeams: 0 };
    refreshVehicles();
    requestAnimationFrame(update);
  }

  function startAdaptiveResolution(gameEngine) {
    if (gameEngine.__rtpAdaptiveResolutionStarted) return;
    gameEngine.__rtpAdaptiveResolutionStarted = true;
    const maximumScale = Math.min(window.devicePixelRatio || 1, 2);
    const minimumScale = Math.min(maximumScale, 1);
    let scale = maximumScale;
    let previousTime = performance.now();
    let accumulated = 0;
    let samples = 0;
    let slowWindows = 0;
    let smoothWindows = 0;
    const setScale = (value) => {
      scale = Math.max(minimumScale, Math.min(maximumScale, value));
      gameEngine.renderer.setPixelRatio(scale);
      globalThis.__rtpRenderScale = scale;
      globalThis.dispatchEvent(new CustomEvent("rtp-render-scale", { detail: { scale } }));
    };
    gameEngine.__rtpSetAdaptiveScale = setScale;
    setScale(scale);

    function sample(now) {
      if (globalThis.__rtpGame?.engine !== gameEngine) return;
      const delta = now - previousTime;
      previousTime = now;
      if (document.visibilityState !== "visible") {
        accumulated = 0;
        samples = 0;
        requestAnimationFrame(sample);
        return;
      }
      if (globalThis.__rtpPerformanceMode !== false) {
        accumulated += delta;
        samples++;
        if (samples >= 60) {
          const average = accumulated / samples;
          if (average > 17.5) {
            slowWindows++;
            smoothWindows = 0;
          } else if (average <= 16.8) {
            smoothWindows++;
            slowWindows = 0;
          } else {
            slowWindows = 0;
            smoothWindows = 0;
          }
          if (slowWindows >= 2) {
            setScale(scale - 0.1);
            slowWindows = 0;
          } else if (smoothWindows >= 3 && scale < maximumScale) {
            setScale(scale + 0.05);
            smoothWindows = 0;
          }
          accumulated = 0;
          samples = 0;
        }
      } else {
        accumulated = 0;
        samples = 0;
      }
      requestAnimationFrame(sample);
    }

    requestAnimationFrame(sample);
  }

  function attachWorldWeapon() {
    const soldier = worldAssets.find((asset) => asset.filename === "army_soldier_character.glb");
    const rifle = worldAssets.find((asset) => asset.filename === "low-poly_hk33.glb");
    if (!soldier || !rifle) return;
    const hand = findNamedObject(soldier.animatedRoot, "mott_var01:RightHand_035");
    if (!hand) throw new Error("The soldier model has no right-hand bone for its rifle.");
    hand.add(rifle.group);
    rifle.group.position.set(0, 0, 0);
    rifle.group.rotation.y = Math.PI / 2;
    const flash = new soldier.THREE.Mesh(
      new soldier.THREE.SphereGeometry(0.055, 6, 4),
      new soldier.THREE.MeshBasicMaterial({ color: 0xffb34d, transparent: true, opacity: 0.9 })
    );
    flash.position.set(0.76, 0.24, 0);
    flash.visible = false;
    rifle.group.add(flash);
    soldier.fireFlash = flash;
  }

  const setPerformanceMode = globalThis.__rtpSetPerformanceMode;
  if (typeof setPerformanceMode === "function") {
    globalThis.__rtpSetPerformanceMode = (enabled) => {
      setPerformanceMode(enabled);
      const gameEngine = globalThis.__rtpGame?.engine;
      if (enabled && gameEngine?.renderer) {
        if (gameEngine.__rtpSetAdaptiveScale) {
          gameEngine.__rtpSetAdaptiveScale(Math.min(window.devicePixelRatio || 1, 2));
        } else {
          startAdaptiveResolution(gameEngine);
        }
      }
    };
  }

  async function loadModel(filename, game, placement) {
    if (filename === "army_soldier_character.glb"
      || filename === "police_dog.glb"
      || filename === "marvels_spider-man_2_-_venom_-_rigged.glb") {
      return buildAnimatedModel(filename, game.scene, game.engine, placement);
    }
    return buildModel(filename, game.scene, game.engine, placement);
  }

  globalThis.__rtpPlaceGlb = async (filename) => {
    if (!allowedModels.has(filename)) throw new Error("That model is not in the supplied GLB collection.");
    if (loading) throw new Error("A model is already being loaded.");
    const game = globalThis.__rtpGame;
    if (!game?.scene || !game.engine?.renderer || game.engine.running === false) {
      throw new Error("Start a game first, then open 3D Models to place an asset.");
    }

    loading = true;
    disposeActiveModel();
    try {
      await getThreeRuntime();
      activeModel = await loadModel(filename, game);
      if (globalThis.__rtpGame?.engine !== game.engine) {
        disposeModels([activeModel]);
        activeModel = null;
        throw new Error("The game changed while the model was loading. Try again.");
      }
      if (activeModel.mixer || activeModel.rotorlessHelicopter || activeModel.breathing) startAnimationLoop();
      return filename;
    } finally {
      loading = false;
    }
  };

  globalThis.__rtpLoadAllGlbs = async () => {
    if (worldLoadPromise) return worldLoadPromise;
    const game = globalThis.__rtpGame;
    if (!game?.scene || !game.engine?.renderer || game.engine.running === false) {
      throw new Error("Start a game first, then load the full GLB world.");
    }
    if (worldGame && worldGame.engine !== game.engine) clearWorldAssets();
    worldGame = game;
    const { THREE } = await getThreeRuntime();
    installNightLighting(game, THREE);
    worldLoadPromise = (async () => {
      const failures = [];
      const treeInstances = [
        { x: 260, z: -310, yaw: 0 },
        { x: 380, z: -310, yaw: 0.6 },
        { x: 260, z: -410, yaw: -0.5 },
        { x: 380, z: -410, yaw: 1.1 },
        { x: 300, z: -440, yaw: 0.2 }
      ];
      for (let index = 0; index < worldModels.length; index++) {
        const filename = worldModels[index];
        if (loadedWorldFiles.has(filename)) continue;
        emitWorldProgress({
          status: "loading",
          filename,
          index: index + 1,
          total: worldModels.length
        });
        try {
          const asset = await loadModel(filename, game, worldPlacements[filename]);
          if (globalThis.__rtpGame?.engine !== game.engine) {
            disposeModels([asset]);
            throw new Error("The game changed while the world was loading.");
          }
          worldAssets.push(asset);
          loadedWorldFiles.add(filename);
          if (filename === "maple_tree.glb") {
            for (const point of treeInstances) {
              const group = asset.group.clone(true);
              group.position.set(point.x, 0, point.z);
              group.rotation.y = point.yaw;
              game.scene.add(group);
              worldAssets.push({ group, filename });
            }
          }
        } catch (error) {
          failures.push(`${filename}: ${error.message}`);
          console.error(error);
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      attachWorldWeapon();
      startAnimationLoop();
      const result = {
        loaded: [...loadedWorldFiles],
        failures,
        total: worldModels.length
      };
      emitWorldProgress({ status: "complete", ...result });
      return result;
    })();
    try {
      return await worldLoadPromise;
    } finally {
      worldLoadPromise = null;
    }
  };

  globalThis.__rtpRemoveGlb = () => {
    disposeActiveModel();
    clearWorldAssets();
  };

  const autoLoadTimer = setInterval(() => {
    const game = globalThis.__rtpGame;
    if (!automaticLoadStarted && game?.scene && game.engine?.renderer && game.engine.running !== false) {
      automaticLoadStarted = true;
      clearInterval(autoLoadTimer);
      startAdaptiveResolution(game.engine);
      globalThis.__rtpLoadAllGlbs().catch((error) => {
        emitWorldProgress({ status: "error", message: error.message });
        console.error(error);
      });
    }
  }, 500);
})();
