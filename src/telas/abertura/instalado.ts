export const ehIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent)

export function modoInstalado(): boolean {
  return (navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches
}
