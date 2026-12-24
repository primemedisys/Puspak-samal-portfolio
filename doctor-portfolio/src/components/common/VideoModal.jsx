import Modal from './Modal';

/** YouTube player in a dialog (privacy-enhanced youtube-nocookie domain). `video` = { videoId, title }. */
export default function VideoModal({ video, onClose }) {
  return (
    <Modal open={Boolean(video)} onClose={onClose} title={video?.title || 'Video'} size="lg">
      {video && (
        <div className="-mx-2 aspect-video overflow-hidden rounded-2xl bg-black sm:mx-0">
          <iframe
            className="size-full"
            src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </Modal>
  );
}
