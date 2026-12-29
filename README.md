# Glittering Play School

React + Vite website with 16 responsive design themes, animated illustrations and enquiry pages.

## Local development

npm install
npm run dev

## Production build

npm run build

Theme 16 is available at /?design=Wings. The design picker switches between all themes.

Enquiries open a WhatsApp draft for the school number. Visit requests require confirmation from the school.

## Hero rhyme video

`public/rhyme.mp4` is a 30-second "Twinkle Twinkle Little Star" (public-domain rhyme). Everything is generated from `video/` using the artwork in `public/`, Python (numpy, opencv-python, pillow, imageio-ffmpeg), Chrome and the Windows Zira voice. To rebuild it, pick any work folder outside the project:

    powershell -ExecutionPolicy Bypass -File video/speak.ps1 C:\path\to\work
    python video/song.py C:/path/to/work
    python video/plane.py C:/path/to/work
    python video/cutouts.py C:/path/to/work
    node video/render.mjs C:/path/to/work
    python video/encode.py C:/path/to/work
