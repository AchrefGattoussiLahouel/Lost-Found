import { AppError } from "./AppError.js";

class PostNotFoundError extends AppError {
  constructor() {
    super({
      status: 404,
      code: "POST_NOT_FOUND",
      message: "Post not found.",
    });
  }
}
class InvalidCategoryError extends AppError {
  constructor() {
    super({
      status: 422,
      code: "INVALID_CATEGORY",
      message: "Category does not exist or is inactive.",
      details: { category: [{ code: "INVALID_CHOICE", params: {} }] },
    });
  }
}

class InvalidPlaceError extends AppError {
  constructor() {
    super({
      status: 422,
      code: "INVALID_PLACE",
      message: "Place does not exist or is inactive.",
      details: { place: [{ code: "INVALID_CHOICE", params: {} }] },
    });
  }
}

class ContactRequiredError extends AppError {
  constructor() {
    super({
      status: 422,
      code: "CONTACT_REQUIRED",
      message: "A contact is required when no createdBy or owner is given.",
      details: { contact: [{ code: "FIELD_REQUIRED", params: {} }] },
    });
  }
}

class InvalidPostStatusError extends AppError {
  constructor() {
    super({
      status: 422,
      code: "INVALID_POST_STATUS",
      message: "Invalid post status.",
    });
  }
}

export {
  PostNotFoundError,
  InvalidCategoryError,
  InvalidPlaceError,
  ContactRequiredError,
  InvalidPostStatusError,
};
