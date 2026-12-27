# Local raw video assets

Place the original/raw teaser video here, for example:

    local-assets/videos/teaser-collection.mp4

Everything in this folder except this README is gitignored and is never
committed or deployed.

## Web-ready file

Export a compressed web MP4 (H.264 video, AAC audio, 9:16 portrait such as
720x1280 or 608x1080, ideally under 5 MB) and place it at:

    public/Videos/teaser-collection.mp4

The homepage teaser modal loads it from `/Videos/teaser-collection.mp4` first,
with `/videos/teaser-collection.mp4` as a fallback.

If you do not want to commit even the compressed web file, host it elsewhere
and update `TEASER_VIDEO_SOURCES` in
`src/react-app/components/TeaserVideoModal.tsx`.
