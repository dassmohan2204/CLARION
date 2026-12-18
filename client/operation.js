// Bound browser jobs even when a worker or a library never calls back.
export async function withTimeout(job, milliseconds, message) {
  let timer;
  try {
    return await Promise.race([job, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), milliseconds);
    })]);
  } finally {
    clearTimeout(timer);
  }
}
