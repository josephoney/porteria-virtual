/**
 * Forma común de "compartir texto", compartida por la implementación nativa y
 * la web. Vive aparte porque cada plataforma resuelve `share` con su propio
 * archivo y las dos tienen que exportar la misma API.
 */
export interface ShareTextInput {
  /** El texto completo que recibe la otra persona, con el link incluido. */
  message: string;
  /** Asunto o título de la hoja de compartir. */
  title?: string;
}
