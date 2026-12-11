import React from "react";
import * as ReactPDF from "@react-pdf/renderer";

const resolvePdfPrimitive = (name, Fallback) => {
  try {
    const primitive = ReactPDF[name];
    if (primitive) return primitive;
  } catch {
    // Vitest partial vi.mock Proxy throws on unmocked exports (e.g. setupTests.js)
  }
  return Fallback;
};

const View = resolvePdfPrimitive("View", ({ children }) => <div>{children}</div>);
const Text = resolvePdfPrimitive("Text", ({ children }) => <span>{children}</span>);
const StyleSheet = resolvePdfPrimitive("StyleSheet", { create: (s) => s });
const Svg = resolvePdfPrimitive("Svg", ({ children, ...props }) => (
  <svg {...props}>{children}</svg>
));
const G = resolvePdfPrimitive("G", ({ children, ...props }) => (
  <g {...props}>{children}</g>
));
const Path = resolvePdfPrimitive("Path", (props) => <path {...props} />);
const Line = resolvePdfPrimitive("Line", (props) => <line {...props} />);
const Circle = resolvePdfPrimitive("Circle", (props) => <circle {...props} />);
const Polygon = resolvePdfPrimitive("Polygon", (props) => (
  <polygon {...props} />
));

export const SOMATOCHART_BOUNDS = Object.freeze({
  xMin: -9,
  xMax: 9,
  yMin: -10,
  yMax: 14,
  viewWidth: 320,
  viewHeight: 240,
  plotLeft: 34,
  plotRight: 286,
  plotTop: 24,
  plotBottom: 216,
});

export const hasValidCoord = (val) =>
  val !== null &&
  val !== undefined &&
  val !== "" &&
  typeof val !== "boolean" &&
  Number.isFinite(Number(val));

const clamp = (num, min, max) => Math.min(max, Math.max(min, num));

/**
 * Projects Heath-Carter Cartesian (X, Y) onto the 320x240 vector viewport.
 * Scale ratio X:Y is 14:8 = 1.75 (~sqrt(3):1), preserving canonical 120-degree somatotype axes.
 * Origin (0, 0) maps cleanly to (160, 136).
 */
export const projectSomatochartPoint = (x, y) => {
  const rawX = Number(x);
  const rawY = Number(y);
  const clampedX = clamp(
    Number.isFinite(rawX) ? rawX : 0,
    SOMATOCHART_BOUNDS.xMin,
    SOMATOCHART_BOUNDS.xMax
  );
  const clampedY = clamp(
    Number.isFinite(rawY) ? rawY : 0,
    SOMATOCHART_BOUNDS.yMin,
    SOMATOCHART_BOUNDS.yMax
  );

  const plotWidth = SOMATOCHART_BOUNDS.plotRight - SOMATOCHART_BOUNDS.plotLeft;
  const plotHeight = SOMATOCHART_BOUNDS.plotBottom - SOMATOCHART_BOUNDS.plotTop;
  const xSpan = SOMATOCHART_BOUNDS.xMax - SOMATOCHART_BOUNDS.xMin;
  const ySpan = SOMATOCHART_BOUNDS.yMax - SOMATOCHART_BOUNDS.yMin;

  const svgX =
    SOMATOCHART_BOUNDS.plotLeft +
    ((clampedX - SOMATOCHART_BOUNDS.xMin) / xSpan) * plotWidth;
  const svgY =
    SOMATOCHART_BOUNDS.plotTop +
    ((SOMATOCHART_BOUNDS.yMax - clampedY) / ySpan) * plotHeight;

  return {
    svgX: Number(svgX.toFixed(2)),
    svgY: Number(svgY.toFixed(2)),
    rawX,
    rawY,
  };
};

const formatCoordNumber = (val) => {
  if (!hasValidCoord(val)) return "—";
  const num = Number(val);
  return num > 0 ? `+${num.toFixed(2)}` : num.toFixed(2);
};

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderWidth: 0.75,
    borderColor: "#d5cfc2",
    borderRadius: 2,
    padding: 5,
  },
  svg: {
    width: "100%",
    height: 152,
  },
  legendContainer: {
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 0.5,
    borderTopColor: "#e2ddd2",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 6,
    marginBottom: 1,
  },
  swatchCurrent: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: "#1b3b2b",
    borderWidth: 1,
    borderColor: "#c29b38",
    marginRight: 3,
  },
  swatchRef: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: "#c29b38",
    borderWidth: 1,
    borderColor: "#032517",
    marginRight: 3,
  },
  swatchPrev: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#7a7f7a",
    marginRight: 3,
  },
  legendLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 6.2,
    color: "#2c322e",
    marginRight: 2,
  },
  legendCoords: {
    fontFamily: "Courier-Bold",
    fontSize: 6.2,
    color: "#032517",
  },
});

export const PdfSomatocartaSvg = React.memo(
  ({
    currentX = null,
    currentY = null,
    refX = null,
    refY = null,
    prevX = null,
    prevY = null,
    translate,
  }) => {
    const t =
      typeof translate === "function"
        ? translate
        : (_key, opts) => opts?._ ?? _key;

    const origin = projectSomatochartPoint(0, 0);
    const vertexMeso = projectSomatochartPoint(0, 12.5);
    const vertexEndo = projectSomatochartPoint(-6.5, -6.5);
    const vertexEcto = projectSomatochartPoint(6.5, -6.5);

    const hasCurrent = hasValidCoord(currentX) && hasValidCoord(currentY);
    const hasRef = hasValidCoord(refX) && hasValidCoord(refY);
    const hasPrev = hasValidCoord(prevX) && hasValidCoord(prevY);

    const currPt = hasCurrent
      ? projectSomatochartPoint(currentX, currentY)
      : null;
    const refPt = hasRef ? projectSomatochartPoint(refX, refY) : null;
    const prevPt = hasPrev ? projectSomatochartPoint(prevX, prevY) : null;

    // Classic Heath-Carter Reuleaux curved envelope path through the three vertices
    const envelopePath = `M ${vertexMeso.svgX} ${vertexMeso.svgY} Q 88 96 ${vertexEndo.svgX} ${vertexEndo.svgY} Q 160 209 ${vertexEcto.svgX} ${vertexEcto.svgY} Q 232 96 ${vertexMeso.svgX} ${vertexMeso.svgY} Z`;

    return (
      <View style={styles.wrapper}>
        <Svg viewBox="0 0 320 240" style={styles.svg}>
          {/* Ivory Laboratory Backdrop */}
          <Polygon
            points="1,1 319,1 319,239 1,239"
            fill="#fcf9f4"
            stroke="#e5dfd3"
            strokeWidth={0.75}
          />

          {/* Heath-Carter Curved Reuleaux Envelope & Inner Structural Triangle */}
          <G>
            <Path
              d={envelopePath}
              fill="#ffffff"
              stroke="#1b3b2b"
              strokeWidth={1.25}
            />
            <Polygon
              points={`${vertexMeso.svgX},${vertexMeso.svgY} ${vertexEndo.svgX},${vertexEndo.svgY} ${vertexEcto.svgX},${vertexEcto.svgY}`}
              fill="none"
              stroke="#c29b38"
              strokeWidth={0.55}
            />
          </G>

          {/* Dotted Cartesian (X=0, Y=0) & 120-Degree Heath-Carter Axes */}
          <G>
            <Line
              x1={SOMATOCHART_BOUNDS.plotLeft}
              y1={origin.svgY}
              x2={SOMATOCHART_BOUNDS.plotRight}
              y2={origin.svgY}
              stroke="#9aa39c"
              strokeWidth={0.75}
              strokeDasharray="3 3"
            />
            <Line
              x1={origin.svgX}
              y1={SOMATOCHART_BOUNDS.plotTop}
              x2={origin.svgX}
              y2={SOMATOCHART_BOUNDS.plotBottom}
              stroke="#9aa39c"
              strokeWidth={0.75}
              strokeDasharray="3 3"
            />
            <Line
              x1={origin.svgX}
              y1={origin.svgY}
              x2={vertexEndo.svgX}
              y2={vertexEndo.svgY}
              stroke="#b6bdb8"
              strokeWidth={0.65}
              strokeDasharray="2 3"
            />
            <Line
              x1={origin.svgX}
              y1={origin.svgY}
              x2={vertexEcto.svgX}
              y2={vertexEcto.svgY}
              stroke="#b6bdb8"
              strokeWidth={0.65}
              strokeDasharray="2 3"
            />
            <Circle cx={origin.svgX} cy={origin.svgY} r={1.8} fill="#c29b38" />
          </G>

          {/* Scale Domain Indicators & Vertex Typography */}
          <G>
            <Text
              x={160}
              y={15}
              textAnchor="middle"
              fill="#032517"
              style={{ fontSize: 7.5, fontFamily: "Times-Bold" }}
            >
              {t("somatotype.vertex_meso", { _: "MESOMORFO" })}
            </Text>
            <Text
              x={64}
              y={229}
              textAnchor="middle"
              fill="#775a00"
              style={{ fontSize: 7.5, fontFamily: "Times-Bold" }}
            >
              {t("somatotype.vertex_endo", { _: "ENDOMORFO" })}
            </Text>
            <Text
              x={256}
              y={229}
              textAnchor="middle"
              fill="#1b3b2b"
              style={{ fontSize: 7.5, fontFamily: "Times-Bold" }}
            >
              {t("somatotype.vertex_ecto", { _: "ECTOMORFO" })}
            </Text>

            <Text
              x={SOMATOCHART_BOUNDS.plotLeft - 2}
              y={origin.svgY - 3}
              textAnchor="end"
              fill="#7a7f7a"
              style={{ fontSize: 5.5, fontFamily: "Courier" }}
            >
              -9
            </Text>
            <Text
              x={SOMATOCHART_BOUNDS.plotRight + 2}
              y={origin.svgY - 3}
              textAnchor="start"
              fill="#7a7f7a"
              style={{ fontSize: 5.5, fontFamily: "Courier" }}
            >
              +9
            </Text>
            <Text
              x={origin.svgX + 4}
              y={SOMATOCHART_BOUNDS.plotTop + 4}
              textAnchor="start"
              fill="#7a7f7a"
              style={{ fontSize: 5.5, fontFamily: "Courier" }}
            >
              +14
            </Text>
            <Text
              x={origin.svgX + 4}
              y={SOMATOCHART_BOUNDS.plotBottom - 1}
              textAnchor="start"
              fill="#7a7f7a"
              style={{ fontSize: 5.5, fontFamily: "Courier" }}
            >
              -10
            </Text>
          </G>

          {/* Plotted Morphological Points & Longitudinal Trajectory */}
          <G>
            {hasPrev && hasCurrent && (
              <Line
                x1={prevPt.svgX}
                y1={prevPt.svgY}
                x2={currPt.svgX}
                y2={currPt.svgY}
                stroke="#7a7f7a"
                strokeWidth={1.2}
                strokeDasharray="2 2"
              />
            )}

            {hasPrev && (
              <Circle
                cx={prevPt.svgX}
                cy={prevPt.svgY}
                r={3.5}
                fill="#7a7f7a"
                stroke="#fcf9f4"
                strokeWidth={0.9}
              />
            )}

            {hasRef && (
              <G>
                <Circle
                  cx={refPt.svgX}
                  cy={refPt.svgY}
                  r={4.8}
                  fill="#c29b38"
                  stroke="#032517"
                  strokeWidth={1.2}
                />
                <Circle
                  cx={refPt.svgX}
                  cy={refPt.svgY}
                  r={1.4}
                  fill="#fcf9f4"
                />
              </G>
            )}

            {hasCurrent && (
              <G>
                <Circle
                  cx={currPt.svgX}
                  cy={currPt.svgY}
                  r={6.6}
                  fill="none"
                  stroke="#c29b38"
                  strokeWidth={1.6}
                />
                <Circle
                  cx={currPt.svgX}
                  cy={currPt.svgY}
                  r={4.2}
                  fill="#1b3b2b"
                  stroke="#fcf9f4"
                  strokeWidth={0.85}
                />
              </G>
            )}
          </G>
        </Svg>

        {/* Compact Coordinate Readout Legend */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={styles.swatchCurrent} />
            <Text style={styles.legendLabel}>
              {t("pdf_report.somatochart_current", { _: "Actual" })}:
            </Text>
            <Text style={styles.legendCoords}>
              ({formatCoordNumber(currentX)}, {formatCoordNumber(currentY)})
            </Text>
          </View>

          {hasRef && (
            <View style={styles.legendItem}>
              <View style={styles.swatchRef} />
              <Text style={styles.legendLabel}>
                {t("pdf_report.somatochart_reference", { _: "Referencia" })}:
              </Text>
              <Text style={styles.legendCoords}>
                ({formatCoordNumber(refX)}, {formatCoordNumber(refY)})
              </Text>
            </View>
          )}

          {hasPrev && (
            <View style={styles.legendItem}>
              <View style={styles.swatchPrev} />
              <Text style={styles.legendLabel}>
                {t("pdf_report.somatochart_previous", { _: "Control Previo" })}:
              </Text>
              <Text style={styles.legendCoords}>
                ({formatCoordNumber(prevX)}, {formatCoordNumber(prevY)})
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }
);

export default PdfSomatocartaSvg;
