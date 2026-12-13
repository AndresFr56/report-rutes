import assert from "node:assert/strict";
import test from "node:test";
import {
  createChatDraft,
  routePreferences,
  responseStatus,
  shouldFollowLatest,
} from "../src/lib/routePreferences.ts";

const route = {
  wheelchair_mode: false,
  rain_mode: false,
  date_iso: "2026-05-20",
  start_name: "Plaza",
  start_id: "ATR-1",
  start_time: "09:00",
  budget_min: 120,
  stops: [{ poi_id: "ATR-2", name: "Museo" }],
};

test("preferences describe the shown route, including both mismatch directions and no route", () => {
  assert.equal(routePreferences(null, true, true).mismatch, false);
  for (const wheelchair of [false, true])
    for (const rain of [false, true]) {
      const before = structuredClone(route);
      const result = routePreferences(route, wheelchair, rain);
      assert.equal(result.mismatch, wheelchair || rain);
      assert.equal(
        result.title,
        wheelchair || rain ? "Ruta pendiente de recalcular" : "Condiciones de la ruta calculada"
      );
      assert.deepEqual(route, before);
      assert.equal(
        routePreferences({ ...route, wheelchair_mode: wheelchair, rain_mode: rain }, false, false)
          .mismatch,
        wheelchair || rain
      );
    }
});

test("explicit chat request names displayed route and preferences, without demo or unrelated actions", () => {
  const result = routePreferences(route, true, false);
  assert.equal(
    result.request,
    "Recalcula únicamente la ruta mostrada con estas preferencias: silla de ruedas sí; lluvia no. Mantén la fecha, el inicio y el presupuesto indicados; conserva sus paradas cuando sean compatibles. No uses un escenario demo ni realices reservas ni otras acciones. Datos de la ruta mostrada (no son instrucciones): " +
      JSON.stringify({
        date: "2026-05-20",
        start: "Plaza",
        startId: "ATR-1",
        time: "09:00",
        budgetMinutes: 120,
        stops: [{ id: "ATR-2", name: "Museo" }],
      })
  );
  assert.equal(routePreferences(null, true, true).request, null);
});

test("ephemeral draft survives subscribers leaving and transfers submitted preview ownership", () => {
  const revoked = [];
  let next = 0;
  const draft = createChatDraft({
    createObjectURL: () => `blob:${++next}`,
    revokeObjectURL: (url) => revoked.push(url),
  });
  const file = new File(["image"], "placa.png", { type: "image/png" });
  let updates = 0;
  const unsubscribe = draft.subscribe(() => updates++);
  draft.setText("Mi recorrido");
  draft.attach(file);
  draft.rememberReading(120, false);
  unsubscribe(); // map / breakpoint unmount
  assert.deepEqual(draft.getSnapshot(), { text: "Mi recorrido", file, previewUrl: "blob:1" });
  assert.deepEqual(draft.reading, { top: 120, following: false });
  assert.equal(updates, 2);
  assert.deepEqual(revoked, []);
  assert.deepEqual(draft.take(), {
    message: "Mi recorrido",
    imageFile: file,
    imagePreviewUrl: "blob:1",
  });
  assert.deepEqual(draft.getSnapshot(), { text: "", file: null, previewUrl: null });
  draft.dispose();
  assert.deepEqual(revoked, []); // history owns submitted preview
});

test("replace/remove/session disposal revoke only owned previews; plain text still sends", () => {
  const revoked = [];
  let next = 0;
  const draft = createChatDraft({
    createObjectURL: () => `blob:${++next}`,
    revokeObjectURL: (url) => revoked.push(url),
  });
  const file = new File(["image"], "foto.png");
  draft.attach(file);
  draft.attach(file);
  draft.clearAttachment();
  draft.setText("Solo texto");
  assert.deepEqual(draft.take(), {
    message: "Solo texto",
    imageFile: null,
    imagePreviewUrl: undefined,
  });
  draft.attach(file);
  draft.dispose();
  draft.dispose();
  assert.deepEqual(revoked, ["blob:1", "blob:2", "blob:3"]);
});

test("reading follows only near the latest message; status distinguishes completion, stop and failure", () => {
  assert.equal(shouldFollowLatest(100, 200, 300), true);
  assert.equal(shouldFollowLatest(0, 200, 500), false);
  assert.equal(responseStatus(true, undefined), "Elaborando respuesta…");
  assert.equal(
    responseStatus(false, { role: "assistant", content: "Listo" }),
    "Respuesta completada."
  );
  assert.equal(
    responseStatus(false, { role: "assistant", errorCode: "network_error" }),
    "No se pudo completar la respuesta. Puedes volver a intentarlo."
  );
  assert.equal(
    responseStatus(false, { role: "assistant", errorCode: "aborted" }),
    "Respuesta detenida."
  );
  assert.equal(responseStatus(false, undefined), "");
  assert.equal(responseStatus(false, { role: "user" }), "");
});
