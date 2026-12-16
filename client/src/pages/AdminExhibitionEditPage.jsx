import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Paper } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { createExhibition, updateExhibition } from '../api/admin';
import { fetchExhibition } from '../api/exhibitions';
import { queryKeys } from '../api/queryKeys';
import { LoadingState } from '../components/LoadingState';
import { PageTitle } from '../components/PageTitle';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { ExhibitionForm, exhibitionToFormValues } from '../features/submissions/ExhibitionForm';
import { useIdParam } from '../utils/useIdParam';

const { admin: texts } = UI_TEXTS;

const FORM_WIDTH = 820;

function useAfterSave(message) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return () => {
    notifications.show({ color: 'ultramarine', message });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.exhibitions.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.citiesAll });
    void navigate(PAGE_ROUTES.ADMIN_EXHIBITIONS);
  };
}

function NewExhibition() {
  const afterSave = useAfterSave(texts.exhibitionCreated);
  return (
    <>
      <PageTitle title={UI_TEXTS.pages.adminExhibitionNew.title} />
      <Paper withBorder p={{ base: 'md', sm: 'lg' }} maw={FORM_WIDTH}>
        <ExhibitionForm
          submitLabel={texts.publish}
          onSubmit={createExhibition}
          onSuccess={afterSave}
        />
      </Paper>
    </>
  );
}

function EditExhibition({ id }) {
  const afterSave = useAfterSave(texts.exhibitionUpdated);
  const query = useQuery({
    queryKey: queryKeys.exhibitions.detail(id),
    queryFn: () => fetchExhibition(id),
  });

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  return (
    <>
      <PageTitle title={UI_TEXTS.pages.adminExhibitionEdit.title} subtitle={query.data.title} />
      <Paper withBorder p={{ base: 'md', sm: 'lg' }} maw={FORM_WIDTH}>
        <ExhibitionForm
          key={id}
          initialValues={exhibitionToFormValues(query.data)}
          submitLabel={texts.saveChanges}
          onSubmit={(input) => updateExhibition(id, input)}
          onSuccess={afterSave}
        />
      </Paper>
    </>
  );
}

export function AdminExhibitionEditPage() {
  const id = useIdParam();
  return (
    <>
      <Anchor
        component={Link}
        to={PAGE_ROUTES.ADMIN_EXHIBITIONS}
        size="sm"
        fw={600}
        mb="sm"
        display="inline-block"
      >
        {texts.backToExhibitions}
      </Anchor>
      {id === null ? <NewExhibition /> : <EditExhibition id={id} />}
    </>
  );
}
