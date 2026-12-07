export default function TaxonomyTab({
  kind,
  title,
  items,
  form,
  newImage,
  saving,
  setForm,
  onAdd,
  onRename,
  onToggle,
  onRemove,
  onUploadImage,
  onRemoveImage,
}) {
  const label = kind === "categories" ? "Category" : "Collection";
  return (
    <section className="tabpage on">
      <div className="panel">
        <h3>{title}</h3>
        <p className="note">Rename labels freely; stable IDs and slugs stay unchanged. Upload one catalogue image per item.</p>
        <form onSubmit={onAdd}>
          <label htmlFor={`${kind}-name`}>{label} Name</label>
          <input
            id={`${kind}-name`}
            value={form}
            maxLength={160}
            autoComplete="off"
            onChange={(event) => setForm(event.target.value)}
          />
          <div className="taxonomy-new-image">
            <div className="taxonomy-thumb">
              {newImage ? (
                <img src={newImage.url} alt={newImage.alt} />
              ) : (
                <span>No image</span>
              )}
            </div>
            <div className="taxonomy-image-actions">
              <label className="btn file-btn" htmlFor={`${kind}-image`}>
                {newImage ? "Replace image" : "Upload image"}
                <input
                  id={`${kind}-image`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={saving}
                  onChange={(event) => onUploadImage(null, event)}
                />
              </label>
              {newImage && (
                <button
                  className="btn"
                  type="button"
                  disabled={saving}
                  onClick={() => onRemoveImage(null)}
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving…" : `Add ${label}`}
          </button>
        </form>
        <div className="taxonomy-list">
          {items.length ? items.map((item) => (
            <div className="taxonomy-row" key={`${item.id}-${item.name}`}>
              <div className="taxonomy-thumb">
                {item.image ? (
                  <img src={item.image.url} alt={item.image.alt} />
                ) : (
                  <span>No image</span>
                )}
              </div>
              <div className="taxonomy-main">
                <input
                  aria-label={`${label} name`}
                  defaultValue={item.name}
                  maxLength={160}
                  onBlur={(event) => onRename(item.id, event.target.value)}
                />
                <span className="slug">/{item.slug}/</span>
                <div className="taxonomy-image-actions">
                  <label className="btn file-btn" htmlFor={`${kind}-image-${item.id}`}>
                    {item.image ? "Replace image" : "Upload image"}
                    <input
                      id={`${kind}-image-${item.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={saving}
                      onChange={(event) => onUploadImage(item, event)}
                    />
                  </label>
                  {item.image && (
                    <button
                      className="btn"
                      type="button"
                      disabled={saving}
                      onClick={() => onRemoveImage(item)}
                    >
                      Remove image
                    </button>
                  )}
                </div>
              </div>
              <button className="btn" type="button" disabled={saving} onClick={() => onToggle(item.id)}>
                {item.published ? "Hide" : "Publish"}
              </button>
              <button className="btn" type="button" disabled={saving} onClick={() => onRemove(item.id)}>
                Remove
              </button>
            </div>
          )) : <div className="empty">No {kind} yet.</div>}
        </div>
      </div>
    </section>
  );
}
