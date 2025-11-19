
import { Story } from '../types';

function parseStory(text: string): Story {
  const titleMatch = text.match(/\[TITLE\]\s*([\s\S]*?)\s*\[STORY\]/);
  const storyMatch = text.match(/\[STORY\]\s*([\s\S]*?)\s*\[MORAL\]/);
  const moralMatch = text.match(/\[MORAL\]\s*([\s\S]*)/);

  const title = titleMatch ? titleMatch[1].trim() : "História Sem Título";
  const storyText = storyMatch ? storyMatch[1].trim() : "Era uma vez...";
  const moral = moralMatch ? moralMatch[1].trim() : "E todos viveram felizes para sempre.";

  const story = storyText.split('\n').filter(p => p.trim() !== '');

  return { title, story, moral };
}


export const generateStoryAndImage = async (topic: string): Promise<{ story: Story, imageUrl: string }> => {
  const { GoogleGenAI, Modality } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const storyPrompt = `
      Crie uma história infantil curta e envolvente com base no seguinte tema: "${topic}".

      A história deve ser mágica, positiva e adequada para crianças de 5 a 8 anos.
      Inclua personagens cativantes e uma lição valiosa.

      Por favor, formate a sua resposta exatamente da seguinte forma, sem adicionar nenhum texto ou explicação extra:

      [TITLE]
      O título da história aqui

      [STORY]
      O corpo da história aqui, dividido em parágrafos.
      Cada parágrafo deve estar em uma nova linha.

      [MORAL]
      A moral da história aqui.
    `;

    // Generate Story
    const storyResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: storyPrompt
    });

    const storyText = storyResponse.text;
    if (!storyText) {
        throw new Error("A resposta da história veio vazia.");
    }
    const story = parseStory(storyText);

    // Generate Image
    // Using gemini-2.5-flash-image is often more stable for this environment than imagen-4.0
    const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { text: `Uma ilustração vibrante e colorida de um livro infantil para a história intitulada "${story.title}". O estilo deve ser mágico, amigável e sonhador. Certifique-se de que a imagem tenha uma proporção de 16:9 (paisagem).` }
            ]
        },
        config: {
            responseModalities: [Modality.IMAGE]
        }
    });

    const base64ImageBytes = imageResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64ImageBytes) {
      throw new Error("A IA não conseguiu gerar uma imagem.");
    }

    const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;

    return { story, imageUrl };
  } catch (error) {
    console.error("Error generating story and image:", error);
    if (error instanceof Error) {
        throw new Error(`Falha ao se comunicar com a IA: ${error.message}`);
    }
    throw new Error("Falha ao se comunicar com a IA. Tente novamente.");
  }
};
