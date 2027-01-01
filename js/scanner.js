/* Reads barcodes from the camera or a photo, using the ZXing library.
   The library is only loaded when it is first needed, so the site opens quickly. */
let reader = null;

function loadReader() {
  if (reader) return Promise.resolve(reader);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "js/vendor/zxing.min.js";
    script.onload = () => {
      const F = ZXing.BarcodeFormat;
      const hints = new Map([
        [ZXing.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A]],
        [ZXing.DecodeHintType.TRY_HARDER, true]
      ]);
      resolve(reader = new ZXing.BrowserMultiFormatReader(hints));
    };
    script.onerror = () => reject(new Error("Scanner file missing"));
    document.head.append(script);
  });
}

let stream = null, timer = null;

async function startCamera(onFound) {
  const status = document.getElementById("scan-status"), box = document.getElementById("viewfinder"), video = document.getElementById("video");
  if (!navigator.mediaDevices) { status.textContent = "This browser can't use the camera here. Type the number or use a photo instead."; return; }
  status.textContent = "Starting the camera…";
  try {
    await loadReader();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } });
    if (!box.isConnected) return stopCamera();      // the person already left this screen
    video.srcObject = stream;
    await video.play();
    box.classList.add("live");
    status.textContent = "Hold the barcode flat inside the frame.";
    timer = setInterval(() => {
      const code = readFrame(video);
      if (code) { stopCamera(); onFound(code); }
    }, 200);
  } catch (error) {
    stopCamera();
    box.classList.remove("live");
    status.textContent = error.name === "NotAllowedError" ? "Camera access is blocked. Allow it in your browser settings, or type the number."
      : error.name === "NotFoundError" ? "No camera found. Type the number or use a photo instead."
      : "The camera didn't start. Type the number or use a photo instead.";
  }
}

// Copies the current camera picture and looks for a barcode in it
const canvas = document.createElement("canvas");
function readFrame(video) {
  if (!video.videoWidth) return null;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d", { willReadFrequently: true }).drawImage(video, 0, 0);
  try {
    const light = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
    return reader.decodeBitmap(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(light))).getText();
  } catch { return null; }                          // no barcode in this picture, so try the next one
}

function stopCamera() {
  clearInterval(timer);
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
}

async function readPhoto(file, onFound) {
  const status = document.getElementById("scan-status"), url = URL.createObjectURL(file);
  status.textContent = "Reading the photo…";
  try {
    await loadReader();
    onFound((await reader.decodeFromImageUrl(url)).getText());
  } catch {
    status.textContent = "No barcode found in that photo. Try a closer, sharper one, or type the number.";
  }
  URL.revokeObjectURL(url);
}
