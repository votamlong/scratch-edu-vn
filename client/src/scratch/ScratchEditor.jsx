import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as Blockly from 'blockly';
import {
  registerScratchBlocks,
  SCRATCH_THEME,
  SCRATCH_TOOLBOX
} from './scratchBlocks.js';

const ScratchEditor = forwardRef(function ScratchEditor(
  { initialWorkspace, onWorkspaceChange },
  ref
) {
  const containerRef = useRef(null);
  const workspaceRef = useRef(null);
  const onChangeRef = useRef(onWorkspaceChange);

  useEffect(() => {
    onChangeRef.current = onWorkspaceChange;
  }, [onWorkspaceChange]);

  useImperativeHandle(ref, () => ({
    getWorkspaceJson() {
      if (!workspaceRef.current) return { blocks: { blocks: [] } };
      return Blockly.serialization.workspaces.save(workspaceRef.current);
    },
    loadWorkspaceJson(json) {
      if (!workspaceRef.current) return;
      workspaceRef.current.clear();
      if (json && json.blocks) {
        try {
          Blockly.serialization.workspaces.load(json, workspaceRef.current);
        } catch (err) {
          console.error('Lỗi nạp khối lệnh:', err);
        }
      }
      if (onChangeRef.current) {
        onChangeRef.current(Blockly.serialization.workspaces.save(workspaceRef.current));
      }
    },
    highlightBlock(blockId) {
      if (workspaceRef.current) {
        workspaceRef.current.highlightBlock(blockId || null);
      }
    },
    getBlockCount() {
      if (!workspaceRef.current) return 0;
      return workspaceRef.current
        .getAllBlocks(false)
        .filter((b) => !b.isShadow() && b.type !== 'scratch_number' && b.type !== 'scratch_text')
        .length;
    }
  }));

  useEffect(() => {
    registerScratchBlocks();
    if (!containerRef.current) return;

    const ws = Blockly.inject(containerRef.current, {
      toolbox: SCRATCH_TOOLBOX,
      media: `${import.meta.env.BASE_URL}blockly-media/`,
      renderer: 'zelos',
      theme: SCRATCH_THEME,
      grid: {
        spacing: 24,
        length: 2,
        colour: '#E2E8F0',
        snap: true
      },
      zoom: {
        controls: true,
        wheel: false,
        startScale: 0.85,
        maxScale: 1.5,
        minScale: 0.5,
        scaleSpeed: 1.15
      },
      trashcan: true,
      sounds: false,
      move: {
        scrollbars: true,
        drag: true,
        wheel: true
      }
    });

    workspaceRef.current = ws;

    if (initialWorkspace && initialWorkspace.blocks) {
      try {
        Blockly.serialization.workspaces.load(initialWorkspace, ws);
      } catch (err) {
        console.error('Lỗi nạp khối ban đầu:', err);
      }
    }

    const changeListener = (event) => {
      if (event.isUiEvent) return;
      if (onChangeRef.current) {
        onChangeRef.current(Blockly.serialization.workspaces.save(ws));
      }
    };
    ws.addChangeListener(changeListener);

    const resizeObserver = new ResizeObserver(() => {
      Blockly.svgResize(ws);
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      ws.removeChangeListener(changeListener);
      ws.dispose();
      workspaceRef.current = null;
    };
  }, []);

  // Reload workspace when switching exercises
  useEffect(() => {
    if (!workspaceRef.current || !initialWorkspace) return;
    workspaceRef.current.clear();
    if (initialWorkspace.blocks) {
      try {
        Blockly.serialization.workspaces.load(initialWorkspace, workspaceRef.current);
      } catch (err) {
        console.error('Lỗi nạp bài tập:', err);
      }
    }
  }, [initialWorkspace]);

  return (
    <div className="relative w-full h-full min-h-[520px] rounded-2xl overflow-hidden border-2 border-slate-200 bg-white shadow-sm">
      <div ref={containerRef} className="w-full h-full scratch-blockly-host" />
    </div>
  );
});

export default ScratchEditor;
