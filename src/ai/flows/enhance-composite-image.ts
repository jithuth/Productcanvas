'use server';

/**
 * @fileOverview A flow to enhance the quality of a composite image.
 *
 * - enhanceCompositeImage - A function that enhances the quality of a composite image.
 * - EnhanceCompositeImageInput - The input type for the enhanceCompositeImage function.
 * - EnhanceCompositeImageOutput - The return type for the enhanceCompositeImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnhanceCompositeImageInputSchema = z.object({
  compositeImage: z
    .string()
    .describe(
      'The composite image (product with new background) as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // Ensure proper documentation for data URIs
    ),
});
export type EnhanceCompositeImageInput = z.infer<typeof EnhanceCompositeImageInputSchema>;

const EnhanceCompositeImageOutputSchema = z.object({
  enhancedImage: z
    .string()
    .describe(
      'The enhanced composite image as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // Ensure proper documentation for data URIs
    ),
});
export type EnhanceCompositeImageOutput = z.infer<typeof EnhanceCompositeImageOutputSchema>;

export async function enhanceCompositeImage(
  input: EnhanceCompositeImageInput
): Promise<EnhanceCompositeImageOutput> {
  return enhanceCompositeImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'enhanceCompositeImagePrompt',
  input: {schema: EnhanceCompositeImageInputSchema},
  output: {schema: EnhanceCompositeImageOutputSchema},
  prompt: `You are an image enhancement expert. Enhance the quality of the given composite image by applying sharpening, noise reduction, and detail enhancement techniques. Do not alter the content of the image, only improve its visual quality.

Composite Image: {{media url=compositeImage}}`,
});

const enhanceCompositeImageFlow = ai.defineFlow(
  {
    name: 'enhanceCompositeImageFlow',
    inputSchema: EnhanceCompositeImageInputSchema,
    outputSchema: EnhanceCompositeImageOutputSchema,
  },
  async input => {
    const {media} = await ai.generate({
      prompt: [{media: {url: input.compositeImage}, text: 'Enhance this image'}],
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });
    return {enhancedImage: media!.url!};
  }
);
