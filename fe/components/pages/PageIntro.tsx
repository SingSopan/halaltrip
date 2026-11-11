interface PageIntroProps { title: string; description?: string; }

export function PageIntro({ title, description }: PageIntroProps) {
  return (
    <div className="page-intro">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}
