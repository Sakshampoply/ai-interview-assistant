import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import interviewReducer from './interviewSlice';

// Redux persist configuration
const persistConfig = {
  key: 'interview-assistant',
  storage,
  whitelist: ['completedInterviews', 'currentSession', 'candidateInfo', 'questions', 'answers', 'questionResults', 'finalSummary', 'hasUnfinishedSession', 'isInterviewActive', 'currentQuestionNumber']
};

const persistedReducer = persistReducer(persistConfig, interviewReducer);

export const store = configureStore({
  reducer: {
    interview: persistedReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export const persistor = persistStore(store);