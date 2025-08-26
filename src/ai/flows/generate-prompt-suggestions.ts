'use server';

/**
 * @fileOverview An AI agent that generates background prompt suggestions for a product image.
 *
 * - generatePromptSuggestions - A function that generates background prompt suggestions.
 * - GeneratePromptSuggestionsInput - The input type for the generatePromptSuggestions function.
 * - GeneratePromptSuggestionsOutput - The return type for the generatePromptSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePromptSuggestionsInputSchema = z.object({
  productPhotoDataUri: z
    .string()
    .describe(
      "A photo of the product, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type GeneratePromptSuggestionsInput = z.infer<typeof GeneratePromptSuggestionsInputSchema>;

const GeneratePromptSuggestionsOutputSchema = z.object({
  suggestions: z
    .array(z.string())
    .length(3)
    .describe('An array of three creative background prompt suggestions.'),
});
export type GeneratePromptSuggestionsOutput = z.infer<typeof GeneratePromptSuggestionsOutputSchema>;

export async function generatePromptSuggestions(
  input: GeneratePromptSuggestionsInput
): Promise<GeneratePromptSuggestionsOutput> {
  return generatePromptSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePromptSuggestionsPrompt',
  input: {schema: GeneratePromptSuggestionsInputSchema},
  output: {schema: GeneratePromptSuggestionsOutputSchema},
  prompt: `You are a creative director specializing in product photography. Analyze the product in the image and generate three distinct, creative, and appealing background prompts for it.

Product Photo: {{media url=productPhotoDataUri}}`,
});

const generatePromptSuggestionsFlow = ai.defineFlow(
  {
    name: 'generatePromptSuggestionsFlow',
    inputSchema: GeneratePromptSuggestionsInputSchema,
    outputSchema: GeneratePromptSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
