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
