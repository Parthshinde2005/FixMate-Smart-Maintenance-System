export default function FormInput({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  hint,
  icon: Icon,
  options,
  rows = 4,
  disabled = false,
  rightElement,
  ...rest
}) {
  const inputClass = `form-control ${error ? 'error' : ''}`;

  let field;
  if (type === 'select') {
    field = (
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        className={inputClass}
        required={required}
        disabled={disabled}
        {...rest}
      >
        {options.map((opt) => {
          const val = typeof opt === 'object' ? opt.value : opt;
          const text = typeof opt === 'object' ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {text}
            </option>
          );
        })}
      </select>
    );
  } else if (type === 'textarea') {
    field = (
      <textarea
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className={inputClass}
        required={required}
        disabled={disabled}
        {...rest}
      />
    );
  } else if (Icon || rightElement) {
    field = (
      <div className="input-with-icon">
        {Icon && <Icon size={16} className="input-icon" />}
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={inputClass}
          style={!Icon ? { paddingLeft: 12, paddingRight: 40 } : rightElement ? { paddingRight: 40 } : undefined}
          required={required}
          disabled={disabled}
          {...rest}
        />
        {rightElement}
      </div>
    );
  } else {
    field = (
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClass}
        required={required}
        disabled={disabled}
        {...rest}
      />
    );
  }

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={name} className="form-label">
          {label}
          {required && <span className="form-required">*</span>}
        </label>
      )}
      {field}
      {error && <span className="form-error">{error}</span>}
      {!error && hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}
