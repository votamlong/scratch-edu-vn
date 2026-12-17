import JSZip from 'jszip';

const DEFAULT_COSTUME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <circle cx="48" cy="48" r="36" fill="#FF9F1C" stroke="#C2410C" stroke-width="4"/>
  <circle cx="36" cy="42" r="5" fill="#1E293B"/>
  <circle cx="60" cy="42" r="5" fill="#1E293B"/>
  <path d="M 36 58 Q 48 68 60 58" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
</svg>`;

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportWorkspaceJson(workspaceJson, slug = 'du-an-scratch') {
  const payload = {
    format: 'ScratchEduVN-JSON-v1',
    exportedAt: new Date().toISOString(),
    workspace: workspaceJson
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${slug}.json`);
}

// Convert our Blockly workspace into a Scratch 3.0 compatible .sb3 zip archive
export async function exportWorkspaceSb3(workspaceJson, slug = 'du-an-scratch') {
  const zip = new JSZip();
  const costumeMd5 = 'b7853f557e4426412e64bb3da6531a99';
  zip.file(`${costumeMd5}.svg`, DEFAULT_COSTUME_SVG);

  const scratchBlocks = {};
  let idCounter = 1;
  const nextId = () => `blk_${idCounter++}`;

  const opcodeMap = {
    event_whenflagclicked: 'event_whenflagclicked',
    motion_movesteps: 'motion_movesteps',
    motion_turnright: 'motion_turnright',
    motion_turnleft: 'motion_turnleft',
    motion_gotoxy: 'motion_gotoxy',
    motion_pointindirection: 'motion_pointindirection',
    motion_changexby: 'motion_changexby',
    motion_changeyby: 'motion_changeyby',
    looks_say: 'looks_say',
    looks_sayforsecs: 'looks_sayforsecs',
    control_repeat: 'control_repeat',
    control_forever: 'control_forever',
    control_if: 'control_if',
    control_if_else: 'control_if_else',
    control_wait: 'control_wait',
    pen_clear: 'pen_clear',
    pen_down: 'pen_penDown',
    pen_up: 'pen_penUp',
    sensing_askandwait: 'sensing_askandwait'
  };

  function convertNode(node, parentId = null, topLevel = false) {
    if (!node) return null;
    const id = nextId();
    const opcode = opcodeMap[node.type] || node.type;
    const entry = {
      opcode,
      next: null,
      parent: parentId,
      inputs: {},
      fields: {},
      shadow: false,
      topLevel
    };
    if (topLevel) {
      entry.x = node.x || 40;
      entry.y = node.y || 40;
    }

    // Simple literal inputs conversion
    for (const [k, inp] of Object.entries(node.inputs || {})) {
      const target = inp?.block || inp?.shadow;
      if (!target) continue;
      if (target.type === 'scratch_number') {
        entry.inputs[k] = [1, [4, String(target.fields?.NUM ?? 0)]];
      } else if (target.type === 'scratch_text') {
        entry.inputs[k] = [1, [10, String(target.fields?.TEXT ?? '')]];
      } else if (k === 'SUBSTACK' || k === 'SUBSTACK2') {
        const subId = convertNode(target, id, false);
        if (subId) entry.inputs[k] = [2, subId];
      }
    }

    scratchBlocks[id] = entry;
    if (node.next?.block) {
      entry.next = convertNode(node.next.block, id, false);
    }
    return id;
  }

  for (const top of workspaceJson?.blocks?.blocks || []) {
    convertNode(top, null, true);
  }

  const projectJson = {
    targets: [
      {
        isStage: true,
        name: 'Stage',
        variables: {},
        lists: {},
        broadcasts: {},
        blocks: {},
        comments: {},
        currentCostume: 0,
        costumes: [
          {
            assetId: costumeMd5,
            name: 'backdrop1',
            md5ext: `${costumeMd5}.svg`,
            dataFormat: 'svg',
            rotationCenterX: 48,
            rotationCenterY: 48
          }
        ],
        sounds: [],
        volume: 100
      },
      {
        isStage: false,
        name: 'NhanVat1',
        variables: {},
        lists: {},
        broadcasts: {},
        blocks: scratchBlocks,
        comments: {},
        currentCostume: 0,
        costumes: [
          {
            assetId: costumeMd5,
            name: 'costume1',
            md5ext: `${costumeMd5}.svg`,
            dataFormat: 'svg',
            rotationCenterX: 48,
            rotationCenterY: 48
          }
        ],
        sounds: [],
        volume: 100,
        visible: true,
        x: 0,
        y: 0,
        size: 100,
        direction: 90,
        draggable: false,
        rotationStyle: 'all around'
      }
    ],
    monitors: [],
    extensions: ['pen'],
    meta: {
      semver: '3.0.0',
      vm: '0.2.0',
      agent: 'ScratchEduVN/1.0'
    },
    scratchEduWorkspace: workspaceJson
  };

  zip.file('project.json', JSON.stringify(projectJson, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${slug}.sb3`);
}

// Convert basic external Scratch 3.0 project.json blocks to our Blockly format
function importStandardSb3Blocks(projectJson) {
  const sprite = (projectJson.targets || []).find((t) => !t.isStage) || projectJson.targets?.[0];
  if (!sprite || !sprite.blocks) return null;
  const blocksMap = sprite.blocks;

  const reverseOpcode = {
    event_whenflagclicked: 'event_whenflagclicked',
    motion_movesteps: 'motion_movesteps',
    motion_turnright: 'motion_turnright',
    motion_turnleft: 'motion_turnleft',
    motion_gotoxy: 'motion_gotoxy',
    motion_pointindirection: 'motion_pointindirection',
    motion_changexby: 'motion_changexby',
    motion_changeyby: 'motion_changeyby',
    looks_say: 'looks_say',
    looks_sayforsecs: 'looks_sayforsecs',
    control_repeat: 'control_repeat',
    control_forever: 'control_forever',
    control_wait: 'control_wait',
    pen_clear: 'pen_clear',
    pen_penDown: 'pen_down',
    pen_penUp: 'pen_up',
    pen_changePenColorParamBy: 'pen_changecolorby',
    sensing_askandwait: 'sensing_askandwait'
  };

  function buildChain(id) {
    if (!id || !blocksMap[id]) return null;
    const raw = blocksMap[id];
    const mappedType = reverseOpcode[raw.opcode];
    if (!mappedType) {
      return raw.next ? buildChain(raw.next) : null;
    }

    const out = { type: mappedType, inputs: {}, fields: {} };

    for (const [key, val] of Object.entries(raw.inputs || {})) {
      if (!Array.isArray(val)) continue;
      if (key === 'SUBSTACK' || key === 'SUBSTACK2') {
        const subId = val[1];
        const subChain = typeof subId === 'string' ? buildChain(subId) : null;
        if (subChain) out.inputs[key] = { block: subChain };
      } else if (Array.isArray(val[1])) {
        const [litType, litVal] = val[1];
        if ([4, 5, 6, 7, 8].includes(litType)) {
          out.inputs[key] = { shadow: { type: 'scratch_number', fields: { NUM: Number(litVal) || 0 } } };
        } else {
          out.inputs[key] = { shadow: { type: 'scratch_text', fields: { TEXT: String(litVal ?? '') } } };
        }
      }
    }

    if (raw.next) {
      const nextNode = buildChain(raw.next);
      if (nextNode) out.next = { block: nextNode };
    }
    return out;
  }

  const tops = Object.entries(blocksMap)
    .filter(([, b]) => b && b.topLevel && !b.shadow)
    .map(([id, b], idx) => {
      const built = buildChain(id);
      if (!built) return null;
      built.x = b.x || 40 + idx * 280;
      built.y = b.y || 40;
      return built;
    })
    .filter(Boolean);

  return { blocks: { languageVersion: 0, blocks: tops } };
}

export async function importProjectFile(file) {
  const name = (file?.name || '').toLowerCase();
  if (name.endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (parsed.workspace?.blocks) return parsed.workspace;
    if (parsed.blocks?.blocks) return parsed;
    throw new Error('Tệp JSON không đúng định dạng dự án ScratchEdu.');
  }

  if (name.endsWith('.sb3')) {
    const zip = await JSZip.loadAsync(file);
    const projEntry = zip.file('project.json');
    if (!projEntry) throw new Error('Tệp .sb3 không chứa project.json hợp lệ.');
    const projJson = JSON.parse(await projEntry.async('string'));
    if (projJson.scratchEduWorkspace?.blocks) {
      return projJson.scratchEduWorkspace;
    }
    const converted = importStandardSb3Blocks(projJson);
    if (converted && converted.blocks.blocks.length > 0) {
      return converted;
    }
    throw new Error('Đã đọc tệp .sb3 nhưng không tìm thấy khối lệnh tương thích.');
  }

  throw new Error('Chỉ hỗ trợ nhập tệp định dạng .sb3 hoặc .json!');
}
