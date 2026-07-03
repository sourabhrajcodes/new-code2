import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Rect, Text, Transformer } from 'react-konva';
import { useEditorStore } from '../store/useEditorStore';
import type { TextElement, PageElement } from '../types';

interface ElementWrapperProps {
  element: PageElement;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (newAttrs: Partial<PageElement>) => void;
}

// ⚡ Bolt Performance Optimization:
// Wrap ElementWrapper in React.memo to prevent O(N) re-renders.
// When selecting or dragging one element, other unselected elements should not re-render.
const ElementWrapper = React.memo<ElementWrapperProps>(({ element, isSelected, onSelect, onChange }) => {
  const shapeRef = useRef<any>(null);
  const trRef = useRef<any>(null);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  if (element.type === 'text') {
    const textEl = element as TextElement;
    return (
      <React.Fragment>
        <Text
          onClick={onSelect}
          onTap={onSelect}
          ref={shapeRef}
          {...textEl}
          text={textEl.content}
          draggable={!element.isLocked}
          onDragEnd={(e) => {
            onChange({
              x: e.target.x(),
              y: e.target.y(),
            });
          }}
          onTransformEnd={() => {
            const node = shapeRef.current;
            const scaleX = node.scaleX();
            const scaleY = node.scaleY();

            node.scaleX(1);
            node.scaleY(1);

            onChange({
              x: node.x(),
              y: node.y(),
              width: Math.max(5, node.width() * scaleX),
              height: Math.max(5, node.height() * scaleY),
            });
          }}
        />
        {isSelected && !element.isLocked && (
          <Transformer
            ref={trRef}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 5 || newBox.height < 5) {
                return oldBox;
              }
              return newBox;
            }}
          />
        )}
      </React.Fragment>
    );
  }

  // Placeholder for tables
  return null;
}, (prevProps, nextProps) => {
  // ⚡ Bolt Performance Optimization:
  // Custom comparison function to ensure we don't re-render purely because inline functions
  // (onSelect, onChange) are recreated. We only care if the element state or selection changes.
  return (
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.element === nextProps.element
  );
});

export const CanvasArea = () => {
  // ⚡ Bolt Performance Optimization:
  // Use granular selectors for Zustand state instead of destructuring the entire state object.
  // This prevents the entire CanvasArea from re-rendering when unrelated state changes.
  const pages = useEditorStore(state => state.pages);
  const activePageId = useEditorStore(state => state.activePageId);
  const selectedElementId = useEditorStore(state => state.selectedElementId);
  const selectElement = useEditorStore(state => state.selectElement);
  const updateElement = useEditorStore(state => state.updateElement);

  const activePage = pages.find(p => p.id === activePageId) || pages[0];
  const [scale] = useState(1);

  const checkDeselect = (e: any) => {
    const clickedOnEmpty = e.target === e.target.getStage() || e.target.name() === 'page-background';
    if (clickedOnEmpty) {
      selectElement(null);
    }
  };

  return (
    <div className="flex-1 bg-gray-100 overflow-auto flex justify-center py-8">
      <div
        className="bg-white shadow-lg relative"
        style={{ width: activePage.width * scale, height: activePage.height * scale }}
      >
        <Stage
          width={activePage.width * scale}
          height={activePage.height * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={checkDeselect}
          onTouchStart={checkDeselect}
        >
          <Layer>
            <Rect
              x={0}
              y={0}
              width={activePage.width}
              height={activePage.height}
              fill="white"
              name="page-background"
            />
            {activePage.elements.map((element) => (
              <ElementWrapper
                key={element.id}
                element={element}
                isSelected={element.id === selectedElementId}
                onSelect={() => selectElement(element.id)}
                onChange={(newAttrs) => updateElement(activePage.id, element.id, newAttrs)}
              />
            ))}
          </Layer>
        </Stage>
      </div>
    </div>
  );
};
