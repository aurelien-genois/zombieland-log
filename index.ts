import { app } from './src/app.js';
const PORT = process.env.PORT || 4005;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});