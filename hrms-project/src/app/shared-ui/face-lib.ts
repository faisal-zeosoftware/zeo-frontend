/**
 * v1.67.16 – the face model used by face punching, shared by My profile › Face punch (self service) and Attendance › Face
 * register (HR). @vladmandic/face-api (MIT), bundled in assets/vendor/face-api, loaded only when a camera dialog opens.
 * Only descriptors (128 numbers per picture) leave the browser – never a photo.
 */
const FACE_LIB = 'assets/vendor/face-api/face-api.js';
const FACE_MODELS = 'assets/vendor/face-api/model';
let faceReady: Promise<void> | null = null;

/** The face library and its three models, once per page load. */
export function loadFace(): Promise<void> {
  if (faceReady) { return faceReady; }
  faceReady = new Promise<void>((resolve, reject) => {
    if ((window as any).faceapi) { resolve(); return; }
    const s = document.createElement('script'); s.src = FACE_LIB; s.async = true;
    s.onload = () => resolve(); s.onerror = () => reject(new Error('face library'));
    document.head.appendChild(s);
  }).then(async () => {
    const f = (window as any).faceapi;
    try { await f.tf.setBackend('webgl'); await f.tf.ready(); } catch { await f.tf.setBackend('cpu'); await f.tf.ready(); }
    await Promise.all([f.nets.tinyFaceDetector.loadFromUri(FACE_MODELS), f.nets.faceLandmark68Net.loadFromUri(FACE_MODELS),
      f.nets.faceRecognitionNet.loadFromUri(FACE_MODELS)]);
  }).catch(e => { faceReady = null; throw e; });
  return faceReady;
}

/** The descriptor of the one face in front of the camera, or null when no face is found. */
export async function faceDescriptor(v: HTMLVideoElement | undefined | null): Promise<number[] | null> {
  if (!v) { return null; }
  const f = (window as any).faceapi;
  const r = await f.detectSingleFace(v, new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })).withFaceLandmarks().withFaceDescriptor();
  return r ? Array.from(r.descriptor as Float32Array).map(x => +x.toFixed(6)) : null;
}

/** v1.67.24 – liveness: the eye openness (eye aspect ratio of the 68 landmarks, about 0.3 open, under 0.2 closed) of the face. */
function ear(p: any[]): number {
  const d = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
  const one = (e: any[]) => (d(e[1], e[5]) + d(e[2], e[4])) / (2 * d(e[0], e[3]) || 1);
  return (one(p.slice(36, 42)) + one(p.slice(42, 48))) / 2;
}

/** v1.67.24 – a blink in front of the camera (a printed photo or a still picture on a phone does not blink): watches the face for up
 *  to `ms` and resolves {ok, descriptor, ears} – ok once the eyes were open, closed and open again. The descriptor is taken with the
 *  eyes open. */
export async function blinkCheck(v: HTMLVideoElement | undefined | null, ms = 6000, onTick?: (state: string) => void):
    Promise<{ ok: boolean; descriptor: number[] | null; ears: number[] }> {
  const f = (window as any).faceapi;
  const ears: number[] = [];
  let descriptor: number[] | null = null; let opened = false; let closed = false;
  if (!v) { return { ok: false, descriptor: null, ears }; }
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = await f.detectSingleFace(v, new f.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 })).withFaceLandmarks().withFaceDescriptor();
    if (r) {
      const e = +ear(r.landmarks.positions).toFixed(3);
      ears.push(e);
      if (e >= 0.25) {
        if (!descriptor) { descriptor = Array.from(r.descriptor as Float32Array).map(x => +x.toFixed(6)); }
        if (closed) { onTick?.('done'); return { ok: true, descriptor, ears }; }
        opened = true; onTick?.('open');
      } else if (e <= 0.2 && opened) { closed = true; onTick?.('closed'); }
    } else { onTick?.('none'); }
    await new Promise(res => setTimeout(res, 60));
  }
  return { ok: false, descriptor, ears };
}
