
import { GoogleGenAI, Type } from '@google/genai';
import { Question, Application, Job, CvProfile } from '../types';
import { getEnv } from '../utils/envUtils';

const getAiClient = () => {
    const apiKey = getEnv('API_KEY');
    if (!apiKey) {
        throw new Error("API_KEY environment variable is not set. Please configure it to use AI features.");
    }
    return new GoogleGenAI({ apiKey });
}

export const analyzeCv = async (cvText: string, jobDescription: string): Promise<{ isMatch: boolean; analysis: string }> => {
  try {
    const ai = getAiClient();
    const prompt = `Act as an expert AI recruiter. A candidate has applied for a job with the following description:
    ---
    JOB DESCRIPTION: "${jobDescription}"
    ---
    Here is the candidate's CV content:
    ---
    CV CONTENT:
    ${cvText}
    ---

    CRITICAL TASK: Analyze if the provided CV is a suitable match for the job description. The decision to proceed is based solely on this analysis. The candidate is a match **only if** their core skills and experience clearly align with the key requirements of the job. For example, if the job requires "5+ years of Python", a CV indicating "1 year of Python" is not a match. Be strict in your evaluation. A weak or irrelevant CV is not a match.

    Return a JSON object with two keys:
    1.  "isMatch": A boolean. This must be \`true\` if the candidate is a clear match to proceed, and \`false\` otherwise.
    2.  "analysis": A string containing a brief, professional analysis explaining your decision.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isMatch: { type: Type.BOOLEAN },
            analysis: { type: Type.STRING }
          },
          required: ['isMatch', 'analysis']
        }
      }
    });
    
    let jsonText = response.text.replace(/```json\n?|\n?```/g, '').trim();
    const jsonResponse = JSON.parse(jsonText);
    return jsonResponse;

  } catch (error) {
    console.error("Error analyzing CV:", error);
    throw new Error("Could not analyze CV. " + (error instanceof Error ? error.message : "API Error"));
  }
};

export const generateMcqs = async (jobDescription: string): Promise<Question[]> => {
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: `Generate 5 multiple choice questions to test a candidate for a "${jobDescription}" role.
            For each question, provide 4 options and specify the correct answer.`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            question: { type: Type.STRING },
                            options: {
                                type: Type.ARRAY,
                                items: { type: Type.STRING }
                            },
                            answer: { type: Type.STRING }
                        },
                        required: ['question', 'options', 'answer']
                    }
                }
            }
        });
        
        let jsonText = response.text.replace(/```json\n?|\n?```/g, '').trim();
        const jsonResponse = JSON.parse(jsonText);
        return jsonResponse as Question[];
    } catch (error) {
        console.error("Error generating MCQs:", error);
        throw new Error("Could not generate MCQs. " + (error instanceof Error ? error.message : "API Error"));
    }
}

export const generateCodingQuestion = async (jobDescription: string): Promise<Question> => {
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: `Generate a single coding problem that is considered "easy" level for a technical interview for a "${jobDescription}" role. The problem should be straightforward, suitable for an initial screening, and focus on basic concepts like array manipulation or string processing. Avoid complex algorithms, data structures, or obscure language tricks. Provide only the problem statement itself, without any introductory text or code snippets.`,
        });
        return { question: response.text };
    } catch (error) {
        console.error("Error generating coding question:", error);
        throw new Error("Could not generate coding question. " + (error instanceof Error ? error.message : "API Error"));
    }
}

export const evaluateCodingSolution = async (question: string, solution: string): Promise<{ isCorrect: boolean; feedback: string }> => {
    try {
        const ai = getAiClient();
        const prompt = `A candidate was given the following coding problem:
        ---
        ${question}
        ---
        
        They provided this solution:
        ---
        ${solution}
        ---

        Please evaluate their solution with strict correctness in mind.
        1. Determine if the solution correctly and completely solves the problem. A partial, buggy, or non-working solution is not correct.
        2. Provide brief, constructive feedback on their code.

        Return a JSON object with two keys:
        1. "isCorrect": A boolean. This must be \`true\` only if the solution is functionally correct and passes all typical edge cases.
        2. "feedback": A string containing your evaluation and feedback.`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        isCorrect: { type: Type.BOOLEAN },
                        feedback: { type: Type.STRING }
                    },
                    required: ['isCorrect', 'feedback']
                }
            }
        });
        
        let jsonText = response.text.replace(/```json\n?|\n?```/g, '').trim();
        const jsonResponse = JSON.parse(jsonText);
        return jsonResponse;

    } catch (error) {
        console.error("Error evaluating coding solution:", error);
        throw new Error("Could not evaluate coding solution. " + (error instanceof Error ? error.message : "API Error"));
    }
}


export const generateFinalReport = async (application: Partial<Application>, job: Job, candidateName: string): Promise<string> => {
    try {
        const ai = getAiClient();
        const transcriptSummary = application.interviewTranscript && application.interviewTranscript.length > 0
            ? `Analyze the following transcript for communication skills, technical knowledge, and overall demeanor. The interview was conducted in ${job.interviewLanguage}.
        ${application.interviewTranscript.map((entry: any) => `${entry.speaker}: ${entry.text}`).join('\n')}`
            : 'Candidate did not reach the interview stage.';

        const mcqSummary = application.mcqScore !== undefined
            ? `Score: ${application.mcqScore} out of ${application.mcqQuestions?.length || 5}`
            : 'Candidate did not reach this stage.';

        const codingSummary = application.codingResult 
            ? `${application.codingResult} (Passed: ${application.codingIsCorrect ? 'Yes' : 'No'})`
            : 'Candidate did not reach this stage.';

        const prompt = `
        Generate a comprehensive hiring report for candidate "${candidateName}" who applied for the role of "${job.title}".
        The report should be professional, objective, and based entirely on the data provided below.
        
        IMPORTANT: If the candidate failed a specific stage (e.g., CV not a match, Low MCQ score, Incorrect Coding Solution), the Final Recommendation MUST be "No Hire".
        Structure your response using Markdown.

        ### Candidate Name
        ${candidateName}

        ### Role Applied For
        ${job.title}
        
        ### CV Analysis Summary
        ${application.cvAnalysis || 'N/A'} (Match: ${application.cvIsMatch ? 'Yes' : 'No'})

        ### MCQ Performance
        ${mcqSummary}

        ### Coding Challenge Result
        ${codingSummary}

        ### AI Interview Summary
        ${transcriptSummary}

        ---
        ### Final Recommendation
        Based on all the above information, provide a final recommendation: (Strong Hire, Hire, Borderline, No Hire). 
        
        ### Justification
        Provide a detailed justification for your choice, explicitly mentioning which stage they failed if applicable.
        `;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating final report:", error);
        throw new Error("Could not generate report. " + (error instanceof Error ? error.message : "API Error"));
    }
}
