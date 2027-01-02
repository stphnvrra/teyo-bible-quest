-- Clarify three published prompts after reviewing their cited passages.
-- Started rounds retain their own payload and continue to score as originally issued.
DO $$
DECLARE
  item record;
  current_text text;
  source_version integer;
  affected boolean := false;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('0d0974ee-4b1a-483c-963f-c4e85b52ee54'::uuid, 'What is the doxology?',
     'Which phrase opens the closing praise in Jude 24–25?',
     '[{"id":"a","text":"To him who is able to keep you from stumbling"},{"id":"b","text":"Glory to God"},{"id":"c","text":"Praise the Lord"},{"id":"d","text":"Amen"}]'::jsonb,
     'a', 'Jude 1:24-25',
     'Jude closes by praising God, who is able to keep believers from stumbling and present them blameless.'),
    ('1f9c484d-872c-4222-8319-e4f0d062ca64'::uuid, 'Who was Onesimus?',
     'How does Paul describe Onesimus in his letter to Philemon?',
     '[{"id":"a","text":"His child in the faith"},{"id":"b","text":"A fellow apostle"},{"id":"c","text":"A Roman governor"},{"id":"d","text":"A bishop"}]'::jsonb,
     'a', 'Philemon 1:10-16',
     'Paul calls Onesimus his child and asks Philemon to receive him as a beloved brother.'),
    ('07666bcb-1e8d-4124-a585-c0e7a5a3911e'::uuid, 'What does Paul say about anxiety?',
     'What does Paul recommend when believers feel anxious?',
     '[{"id":"a","text":"Pray with thanksgiving"},{"id":"b","text":"Hide their concerns"},{"id":"c","text":"Rely on wealth"},{"id":"d","text":"Stop asking for help"}]'::jsonb,
     'a', 'Philippians 4:6-7',
     'Paul encourages believers to bring their requests to God in prayer with thanksgiving.')
  ) AS corrections(id, old_text, question_text, options, answer_id, reference, explanation)
  LOOP
    SELECT q.question_text INTO current_text FROM public.questions q WHERE q.id=item.id;
    -- Fresh installations may not yet have imported these legacy questions.
    IF NOT FOUND THEN CONTINUE; END IF;
    IF current_text IS DISTINCT FROM item.old_text THEN
      RAISE EXCEPTION 'Unexpected source text for launch correction %', item.id;
    END IF;
    UPDATE public.questions SET question_text=item.question_text, options=item.options,
      correct_option_id=item.answer_id, scripture_reference=item.reference,
      explanation=item.explanation, version=coalesce(version,1)+1
      WHERE id=item.id RETURNING version INTO source_version;
    UPDATE public.fixed_quest_items SET
      content=content || jsonb_build_object('question_text',item.question_text,'options',item.options,
        'correct_option_id',item.answer_id,'scripture_reference',item.reference,
        'explanation',item.explanation,'version',source_version),
      content_key='q:' || md5(lower(regexp_replace(trim(item.question_text),'[[:space:]]+',' ','g')))
      WHERE mode='quiz' AND source_question_id=item.id;
    IF FOUND THEN affected := true; END IF;
  END LOOP;
  IF affected THEN
    UPDATE public.fixed_quest_levels l SET assignment_version=assignment_version+1
      WHERE l.mode='quiz' AND l.level IN (
        SELECT i.level FROM public.fixed_quest_items i WHERE i.mode='quiz' AND i.source_question_id IN (
          '0d0974ee-4b1a-483c-963f-c4e85b52ee54'::uuid,
          '1f9c484d-872c-4222-8319-e4f0d062ca64'::uuid,
          '07666bcb-1e8d-4124-a585-c0e7a5a3911e'::uuid
        )
      );
  END IF;
END $$;
