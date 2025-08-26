'use server';

/**
 * @fileOverview An AI agent that generates a background for a product image based on a text prompt.
 *
 * - generateBackground - A function that handles the background generation process.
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
  generatedBackgroundDataUri: z
    .string()
    .describe(
      'The generated background image as a data URI, including MIME type and Base64 encoding.'
    ),
});
export type GenerateBackgroundOutput = z.infer<typeof GenerateBackgroundOutputSchema>;

export async function generateBackground(input: GenerateBackgroundInput): Promise<GenerateBackgroundOutput> {
  return generateBackgroundFlow(input);
}

const generateBackgroundPrompt = ai.definePrompt({
  name: 'generateBackgroundPrompt',
  input: {schema: GenerateBackgroundInputSchema},
  output: {schema: GenerateBackgroundOutputSchema},
  prompt: `Generate a background image based on the following prompt for the product image provided.

Product Image: {{media url=productPhotoDataUri}}
Background Prompt: {{{backgroundPrompt}}}

Ensure the generated background seamlessly integrates with the product image.
`, // Ensure that the prompt is well structured, especially for media files.
});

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
          text: `Generate a new background for this product image based on the following prompt: ${input.backgroundPrompt}`,
        },
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });
    return {generatedBackgroundDataUri: media.url!};
  }
);
