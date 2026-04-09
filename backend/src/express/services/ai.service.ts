export const aiService = {
  async chat(message: string) {
    return {
      response: 'AI chatbot response will be implemented here',
      message,
    };
  },

  async recommendCourses(userId: string) {
    return {
      recommendations: [],
      userId,
    };
  },
};
