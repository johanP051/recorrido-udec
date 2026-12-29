/** Un solo canal para todo lo que se dice: texto en pantalla, lector de pantalla y, si se pide, voz. */
export class Announcer {
  speaking = false
  private timer = 0

  constructor(private box: HTMLElement) {}

  say(text: string, seconds = 5): void {
    this.box.textContent = text
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => { this.box.textContent = '' }, seconds * 1000)
    if (!this.speaking) return
    speechSynthesis.cancel()
    const voice = new SpeechSynthesisUtterance(text)
    voice.lang = 'es-CO'
    speechSynthesis.speak(voice)
  }

  setSpeaking(on: boolean): void {
    this.speaking = on
    if (!on) speechSynthesis.cancel()
  }
}
