'use server';

/**
 * @fileOverview An AI agent that generates a new background for a product image,
 * segments the product, and places it on the new background.
 *
 * - generateBackground - A function that handles the background generation and composition process.
 * - GenerateBackgroundInput - The input type for the generateBackground function.
 * - GenerateBackgroundOutput - The return type for the generateBackground function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBackgroundInputSchema = z.object({
  productPhotoDataUri: z
    .string()
    .describe(
      "A photo of the product, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  backgroundPrompt: z.string().describe('The text prompt describing the desired background.'),
});
export type GenerateBackgroundInput = z.infer<typeof GenerateBackgroundInputSchema>;

const GenerateBackgroundOutputSchema = z.object({
  compositeImage: z
    .string()
    .describe(
      'The composite image with the product on the new background as a data URI, including MIME type and Base64 encoding.'
    ),
});
export type GenerateBackgroundOutput = z.infer<typeof GenerateBackgroundOutputSchema>;

export async function generateBackground(input: GenerateBackgroundInput): Promise<GenerateBackgroundOutput> {
  return generateBackgroundFlow(input);
}

const generateBackgroundFlow = ai.defineFlow(
  {
    name: 'generateBackgroundFlow',
    inputSchema: GenerateBackgroundInputSchema,
    outputSchema: GenerateBackgroundOutputSchema,
  },
  async input => {
    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        {media: {url: input.productPhotoDataUri}},
        {
          text: `Identify the main product in the image. Generate a new background for this product based on the following prompt: "${input.backgroundPrompt}". Place the segmented product onto the newly generated background to create a final composite image.`,
        },
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });
    if (!media?.url) {
      throw new Error('Image generation failed');
    }
    return {compositeImage: media.url};
  }
);
