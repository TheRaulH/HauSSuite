import { Check, LayoutTemplate } from 'lucide-react';
import { FORMATS } from '../utils/templateModel';
import { Card, StepHeading, EmptyBox, Chip } from '../suite/ui';

const THUMB_SCALE = 0.2;

export default function DesignSelector({
  designs,
  selectedDesignId,
  onSelectDesign,
  selectedFormatIds,
  onToggleFormat,
  previewProduct,
  step,
}) {
  if (designs.length === 0) {
    return (
      <EmptyBox icon={LayoutTemplate}>
        Todavía no hay diseños definidos — agrégalos en src/templates/definitions.js.
      </EmptyBox>
    );
  }

  const selectedDesign = designs.find((d) => d.id === selectedDesignId);

  return (
    <Card aria-label="Diseño y formatos">
      <StepHeading
        step={step}
        title="Diseño"
        hint="Elige la plantilla, los formatos a generar y revisa la vista previa."
        aside={selectedDesign && <Chip tone="sand">{selectedDesign.nombre}</Chip>}
      />

      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Diseños disponibles">
        {designs.map((design) => {
          const previewFormat =
            design.formatos.square ?? Object.values(design.formatos)[0];

          const isSelected = design.id === selectedDesignId;

          return (
            <button
              key={design.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectDesign(design.id)}
              className={`relative border-2 rounded-2xl rounded-bl-none overflow-hidden flex flex-col text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-haus-blue/40 ${
                isSelected
                  ? 'border-haus-blue bg-white'
                  : 'border-haus-sky bg-white hover:border-haus-blue/50'
              }`}
            >
              <div
                style={{
                  width: previewFormat.width * THUMB_SCALE,
                  height: previewFormat.height * THUMB_SCALE,
                  overflow: 'hidden',
                }}
                className="bg-haus-cream"
              >
                <div
                  style={{
                    transform: `scale(${THUMB_SCALE})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <previewFormat.Component
                    product={previewProduct}
                    image={previewProduct?.imagen}
                  />
                </div>
              </div>

              {isSelected && (
                <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-haus-blue text-white flex items-center justify-center">
                  <Check size={14} aria-hidden />
                </span>
              )}

              <p
                className={`text-sm px-3 py-2 truncate ${isSelected ? 'font-semibold text-haus-blue' : 'font-medium text-gray-700'}`}
                title={design.nombre}
              >
                {design.nombre}
              </p>
            </button>
          );
        })}
      </div>

      {selectedDesign && (
        <>
          <div>
            <h4 className="font-medium text-gray-800 mb-2 text-sm">
              Formatos a generar
            </h4>

            <div className="flex flex-wrap gap-2">
              {FORMATS.map((format) => {
                const isChecked = selectedFormatIds.includes(format.id);
                const available = Boolean(selectedDesign.formatos[format.id]);

                return (
                  <label
                    key={format.id}
                    className={`flex items-center gap-1.5 px-4 py-1.5 text-sm rounded-full border-2 transition-colors focus-within:ring-2 focus-within:ring-haus-blue/40 ${
                      !available
                        ? 'opacity-40 cursor-not-allowed border-transparent bg-haus-cream text-gray-400'
                        : isChecked
                          ? 'border-haus-blue bg-haus-blue text-white font-medium cursor-pointer'
                          : 'border-transparent bg-haus-cream text-gray-600 hover:bg-haus-sky cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={!available}
                      onChange={() => onToggleFormat(format.id)}
                      className="sr-only"
                    />
                    {isChecked && <Check size={14} aria-hidden />}
                    {format.label}
                  </label>
                );
              })}
            </div>
          </div>

          {selectedFormatIds.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-800 mb-2 text-sm">Vista previa</h4>

              <div className="bg-haus-sky/40 border border-haus-sky rounded-3xl rounded-bl-none p-6">
                <div className="flex flex-wrap items-start justify-center gap-8">
                  {selectedFormatIds.map((formatId) => {
                    const format = FORMATS.find((f) => f.id === formatId);
                    const previewFormat = selectedDesign.formatos[formatId];

                    if (!format || !previewFormat) return null;

                    const MAX_PREVIEW_WIDTH = 500;
                    const MAX_PREVIEW_HEIGHT = 650;

                    const scale = Math.min(
                      MAX_PREVIEW_WIDTH / previewFormat.width,
                      MAX_PREVIEW_HEIGHT / previewFormat.height,
                      1
                    );

                    return (
                      <div
                        key={formatId}
                        className="flex flex-col items-center gap-2"
                      >
                        <Chip tone="blue">{format.label}</Chip>

                        <div
                          className="bg-white shadow-md overflow-hidden"
                          style={{
                            width: previewFormat.width * scale,
                            height: previewFormat.height * scale,
                          }}
                        >
                          <div
                            style={{
                              width: previewFormat.width,
                              height: previewFormat.height,
                              transform: `scale(${scale})`,
                              transformOrigin: 'top left',
                            }}
                          >
                            <previewFormat.Component
                              product={previewProduct}
                              image={previewProduct?.imagen}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
