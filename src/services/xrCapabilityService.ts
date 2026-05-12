export class XrCapabilityService {
  public async isImmersiveVrSupported(): Promise<boolean> {
    if (!("xr" in navigator) || !navigator.xr) {
      return false;
    }

    try {
      return await navigator.xr.isSessionSupported("immersive-vr");
    } catch {
      return false;
    }
  }
}
