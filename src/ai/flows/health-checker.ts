// 'use server';

/**
 * @fileOverview An AI agent that scans order contents and provides relevant health warnings and possible conflicts based on the products ordered.
 *
 * - healthChecker - A function that handles the health checking process.
 * - HealthCheckerInput - The input type for the healthChecker function.
 * - HealthCheckerOutput - The return type for the healthChecker function.
 */

'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HealthCheckerInputSchema = z.object({
  orderContents: z
    .array(z.string())
    .describe('An array of medicine names in the order.'),
});
export type HealthCheckerInput = z.infer<typeof HealthCheckerInputSchema>;

const HealthCheckerOutputSchema = z.object({
  warnings: z
    .array(z.string())
    .describe('An array of health warnings based on the order contents.'),
  conflicts: z
    .array(z.string())
    .describe(
      'An array of possible conflicts between the medicines in the order.'
    ),
});
export type HealthCheckerOutput = z.infer<typeof HealthCheckerOutputSchema>;

export async function healthChecker(input: HealthCheckerInput): Promise<HealthCheckerOutput> {
  return healthCheckerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'healthCheckerPrompt',
  input: {schema: HealthCheckerInputSchema},
  output: {schema: HealthCheckerOutputSchema},
  prompt: `You are a pharmacist who checks the contents of a customer's order for potential health warnings and conflicts.

  Based on the medicines in the order, identify any potential health warnings and conflicts.

  Medicines in order: {{orderContents}}

  Return the warnings and conflicts in the specified JSON format.
  `,
});

const healthCheckerFlow = ai.defineFlow(
  {
    name: 'healthCheckerFlow',
    inputSchema: HealthCheckerInputSchema,
    outputSchema: HealthCheckerOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
