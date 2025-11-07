import { GoogleGenAI, Modality } from "@google/genai";

interface GenerateImagePayload {
    model: string;
    prompt: string;
    negativePrompt?: string;
    config: {
        numberOfImages: number;
        outputMimeType: string;
        aspectRatio: string;
    };
}

export const generateImage = async (prompt: string, aspectRatio: string, negativePrompt?: string, numberOfImages: number = 1): Promise<string[] | null> => {
  try {
    // The API key is sourced from the environment variable `process.env.API_KEY`
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    
    const payload: GenerateImagePayload = {
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: numberOfImages,
          outputMimeType: 'image/jpeg',
          aspectRatio: aspectRatio,
        },
    };

    if (negativePrompt && negativePrompt.trim()) {
        payload.negativePrompt = negativePrompt.trim();
    }
    
    const response = await ai.models.generateImages(payload);

    if (response.generatedImages && response.generatedImages.length > 0) {
      return response.generatedImages.map(img => img.image.imageBytes);
    }

    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate image. Please check your prompt or API key. Details: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the image.");
  }
};

export const editImage = async (prompt: string, imageBase64: string, imageMimeType: string): Promise<string | null> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType: imageMimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData) {
          return part.inlineData.data;
        }
      }

      return null;
    } catch (error) {
        console.error("Error editing image:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to edit image. Please check your prompt or API key. Details: ${error.message}`);
        }
        throw new Error("An unknown error occurred while editing the image.");
    }
};