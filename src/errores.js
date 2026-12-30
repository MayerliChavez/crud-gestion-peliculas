// Error esperado, con el código HTTP que debe recibir quien hizo la petición.
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = { AppError };
