import multer from "multer";
import path from "path";
import fs from "fs";


// ======================================
// UPLOAD DIRECTORY
// ======================================

const uploadDir =
  path.join(
    process.cwd(),
    "uploads"
  );


if (
  !fs.existsSync(
    uploadDir
  )
) {

  fs.mkdirSync(
    uploadDir,
    {
      recursive: true,
    }
  );
}


// ======================================
// STORAGE
// ======================================

const storage =
  multer.diskStorage({

    destination:
      function (
        req,
        file,
        cb
      ) {

        cb(
          null,
          uploadDir
        );
      },


    filename:
      function (
        req,
        file,
        cb
      ) {

        const extension =
          path.extname(
            file.originalname
          ) || ".jpg";


        const filename =
          `inspection-${Date.now()}-${Math.round(
            Math.random() * 100000
          )}${extension}`;


        cb(
          null,
          filename
        );
      },

  });


// ======================================
// FILE FILTER
// ======================================

const fileFilter =
  function (
    req,
    file,
    cb
  ) {

    if (
      file.mimetype.startsWith(
        "image/"
      )
    ) {

      cb(
        null,
        true
      );

    } else {

      cb(
        new Error(
          "Only image files are allowed."
        )
      );
    }
  };


// ======================================
// MULTER
// ======================================

export const uploadInspectionImage =
  multer({

    storage,

    limits: {

      fileSize:
        10 * 1024 * 1024,

      files:
        6,

    },

    fileFilter,

  });