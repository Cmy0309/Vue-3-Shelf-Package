export default {
    shelf: {
        routes: {},
        views: {
            shelf_calendar_view: {
                all: 'All titles',
                empty: 'No releases in this period',
                load_failed: 'Failed to load the calendar.',
                mine: 'My shelf',
                month: 'Month',
                next: 'Next',
                on_shelf: 'On my shelf',
                previous: 'Previous',
                today: 'Today',
                week: 'Week',
            },
            shelf_discover_view: {
                tip_want: 'Want',
                tip_watched: 'Watched',
                batch_confirmation: {
                    cancel: 'Cancelled',
                    message: 'Update the {count} selected title(s)?',
                    title: 'Update Titles',
                },
                batch_failed: 'Failed to update the titles.',
                batch_partial: '{failed} title(s) could not be added.',
                batch_want: 'Want to Watch ({count})',
                batch_watched: 'Watched ({count})',
                choose: 'Choose',
                country: 'Country',
                from_sources: 'From the data sources',
                in_library: 'Already in the library',
                load_failed: 'Failed to load the titles.',
                provider_errors: 'Could not reach: {providers}',
                search: 'Search series, films, anime...',
                seasons: {
                    fall: 'Autumn (Oct)',
                    spring: 'Spring (Apr)',
                    summer: 'Summer (Jul)',
                    winter: 'Winter (Jan)',
                },
                select: 'Select several',
                tabs: {
                    anime_season: 'Anime Season',
                    library: 'Library',
                    search: 'Search Results',
                    trending: 'Trending',
                    year: 'By Year',
                },
                type: 'Type',
                want: 'Want to watch',
                watched: 'Watched',
                year: 'Year',
            },
            shelf_home_view: {
                all: 'All ({count})',
                country: 'Country',
                episodes: 'Tick episodes',
                empty: 'Your shelf is empty. Find titles to add.',
                favorite: 'Favourites',
                load_failed: 'Failed to load your shelf.',
                mark_watched: 'Mark as watched',
                mark_watched_confirmation: {
                    cancel: 'Cancelled',
                    message: 'Mark every released episode of {name} as watched?',
                    title: 'Mark as Watched',
                },
                next: 'Next: {label}',
                plus_one: 'Watched the next episode',
                plus_one_confirmation: {
                    cancel: 'Cancelled',
                    message: 'Mark the next episode of {name} as watched?',
                    title: '+1 Episode',
                },
                plus_one_done: '{name}: one more episode watched.',
                release_status: 'Release',
                save_failed: 'Failed to save.',
                tip_episodes: 'Episodes',
                tip_plus_one: '+1 Episode',
                tip_watched: 'Watched',
                type: 'Type',
            },
            shelf_person_view: {
                in_library: 'In the Library',
                load_failed: 'Failed to load the person.',
                other_works: 'Other Works',
                want: 'Want to watch',
                watched: 'Watched',
            },
            shelf_title_detail_view: {
                add_first: 'Add the title to your shelf to tick episodes.',
                add_season: 'Add Season',
                admin: {
                    delete: 'Delete Title',
                    edit: 'Edit Title',
                    merge: 'Merge a Duplicate',
                    sync: 'Sync from Sources',
                    upload_banner: 'Upload Banner',
                    upload_poster: 'Upload Poster',
                },
                credits: 'Cast & Crew',
                delete_confirmation: {
                    cancel: 'Delete title cancelled',
                    message: "Delete this title? Everyone's records of it are removed too.",
                    title: 'Delete Title',
                },
                delete_run: 'Delete Watch Record',
                delete_run_confirmation: {
                    cancel: 'Delete watch record cancelled',
                    message: 'Delete this watch record and its ticked episodes?',
                    title: 'Delete Watch Record',
                },
                edit_season: 'Edit Season',
                episodes: 'Episodes',
                favorite: 'Favourite',
                load_failed: 'Failed to load the title.',
                manage: 'Manage',
                minutes: '{count} min',
                new_run: 'New Watch Record',
                no_episodes: 'No episodes yet',
                note: 'My note',
                primary: 'Primary',
                progress: 'Watched {count}/{total} · {released} out',
                rating: 'My rating',
                released: 'Out: {count}/{total}',
                report_release: 'Report New Release',
                run: 'Watch Record',
                run_no: 'Record {no}',
                run_scope_all: 'Whole title',
                save_failed: 'Failed to save.',
                season: 'Season {no}',
                set_primary: 'Make Primary',
                sources: 'Data Sources',
                summary_less: 'Show less',
                summary_more: 'Show more',
                view_grid: 'Tick',
                view_calendar: 'Calendar',
                view_schedule: 'Schedule',
                want: 'Want to Watch',
                watched: 'Watched',
                watched_confirmation: {
                    cancel: 'Cancelled',
                    message: 'Mark every released episode as watched?',
                    title: 'Mark as Watched',
                },
            },
        },
        components: {
            create_shelf_title_dialog: {
                buttons: {
                    create: 'Create',
                },
                confirmation: {
                    cancel: 'Create title cancelled',
                    message: 'Create this title?',
                    title: 'Create Title',
                },
                create_failed: 'Failed to create the title.',
                title: 'Create Title',
                validation_failed: 'Please check the form.',
            },
            edit_shelf_season_dialog: {
                buttons: {
                    delete: 'Delete Season',
                    save: 'Save',
                },
                confirmation: {
                    cancel: 'Save season cancelled',
                    message: 'Save the season and its episodes?',
                    title: 'Save Season',
                },
                delete_confirmation: {
                    cancel: 'Delete season cancelled',
                    message: "Delete this season, its episodes and everyone's episode records of it?",
                    title: 'Delete Season',
                },
                delete_failed: 'Failed to delete the season.',
                save_failed: 'Failed to save the season.',
                title_create: 'Add Season',
                title_edit: 'Edit Season',
                units: 'Episodes',
                validation_failed: 'Please check the season and its episodes.',
            },
            edit_shelf_title_dialog: {
                buttons: {
                    edit: 'Save',
                },
                confirmation: {
                    cancel: 'Edit title cancelled',
                    message: 'Save the changes?',
                    title: 'Edit Title',
                },
                edit_failed: 'Failed to save the title.',
                load_failed: 'Failed to load the title.',
                title: 'Edit Title',
                validation_failed: 'Please check the form.',
            },
            edit_shelf_value_map_dialog: {
                buttons: {
                    save: 'Save',
                },
                confirmation: {
                    cancel: 'Save mapping cancelled',
                    message: 'Save the mapping?',
                    title: 'Map Source Value',
                },
                form: {
                    dictionary_value: {
                        label: 'Dictionary Value',
                    },
                    source: {
                        label: 'Source Value',
                    },
                    status: {
                        label: 'Status',
                    },
                },
                rules: {
                    dictionary_value_required: 'Choose a dictionary value.',
                    status_required: 'Choose a status.',
                },
                save_failed: 'Failed to save the mapping.',
                title: 'Map Source Value',
                validation_failed: 'Please check the form.',
            },
            shelf_episode_picker_dialog: {
                hint: 'Right-click: mark all up to here',
                load_failed: 'Failed to load the episodes.',
                no_episodes: 'No episodes yet.',
                progress: 'Watched {count} of {total}',
                save_failed: 'Failed to save.',
                season: 'Season {no}',
                title: 'Episodes',
            },
            shelf_title_preview_dialog: {
                title: 'Preview',
                first_release: 'First released {date}',
                seasons: 'Seasons',
                season_no: 'Season {no}',
                units: 'Episodes: {count}',
                credits: 'Cast & Crew',
                source: 'From {provider}',
                open_source: 'Open on the source site',
                load_failed: 'The data source could not be loaded.',
                minutes: '{count} min',
                buttons: {
                    add: 'Add to Library',
                    watched: 'Watched',
                    want: 'Want to Watch',
                },
            },
            import_shelf_title_dialog: {
                added: '{name} was added to your shelf.',
                buttons: {
                    merge: 'Add to Selected Title',
                    new: 'Import as New Title',
                },
                card_confirmation: {
                    cancel: 'Cancelled',
                    message: 'Import {name} into the library?',
                    message_shelf: 'Add {name} to your shelf?',
                    title: 'Add Title',
                },
                confirmation: {
                    cancel: 'Import cancelled',
                    message: 'Import the title with your choice?',
                    title: 'Import Title',
                },
                import_failed: 'Failed to import the title.',
                imported: 'Title imported.',
                message: 'The library already has titles named "{name}". Is it one of them?',
                title: 'Same Title?',
            },
            merge_shelf_titles_dialog: {
                buttons: {
                    merge: 'Merge',
                },
                confirmation: {
                    cancel: 'Merge cancelled',
                    message: 'Merge the titles?',
                    title: 'Merge Titles',
                },
                merge_failed: 'Failed to merge the titles.',
                message: 'Merge into "{name}". The chosen title is then deleted.',
                placeholder: 'Search a title',
                title: 'Merge a Duplicate',
            },
            person_chip: {
                open: 'Open {name}',
            },
            poster_card: {
                favorite: 'Favourite',
                not_in_library: 'New',
                open: 'Open {name}',
                progress: 'Watched {count}/{total}',
                released: '{count} out',
                released_all: 'All {total} out',
                released_today: '+{count} today',
                released_of: '{count}/{total} out',
            },
            poster_wall: {
                empty: 'Nothing here yet',
                load_more: 'Load More',
            },
            provider_attribution: {
                prefix: 'Data sources:',
            },
            provider_ratings: {
                count: '({count})',
                score: '{provider} {score}',
                votes: '{count} votes',
            },
            report_shelf_release_dialog: {
                buttons: {
                    send: 'Send',
                },
                confirmation: {
                    cancel: 'Report cancelled',
                    message: 'Send the release report?',
                    title: 'Report a New Release',
                },
                form: {
                    reported_up_to: {
                        label: 'Released up to episode',
                    },
                    season: {
                        label: 'Season',
                    },
                },
                rules: {
                    reported_up_to_required: 'Enter the episode.',
                    season_required: 'Choose a season.',
                },
                season: 'Season {no}',
                send_failed: 'Failed to send the report.',
                title: 'Report a New Release',
                validation_failed: 'Please check the form.',
            },
            save_shelf_unit_position_dialog: {
                buttons: {
                    save: 'Save',
                },
                confirmation: {
                    cancel: 'Save position cancelled',
                    message: 'Save where you stopped?',
                    title: 'Save Position',
                },
                form: {
                    length: {
                        label: 'Episode length (minutes)',
                    },
                    position: {
                        label: 'Stopped at (minutes)',
                    },
                },
                rules: {
                    position_required: 'Enter where you stopped.',
                },
                save_failed: 'Failed to save the position.',
                saved: 'Position saved.',
                title: 'Where did you stop in {label}?',
            },
            shelf_releases_widget: {
                empty: 'No episodes',
                load_failed: 'Failed to load the releases.',
                range: {
                    today: 'Today ({count})',
                    week: 'Next 7 Days ({count})',
                    yesterday: 'Yesterday ({count})',
                },
            },
            shelf_continue_widget: {
                empty: 'Nothing in progress',
                load_failed: 'Failed to load the shelf.',
                next: 'Next: {label}',
            },
            shelf_release_report_table: {
                action: {
                    accept: {
                        confirmation: {
                            cancel: 'Accept cancelled',
                            message: 'Mark the season as released up to episode {count}?',
                            title: 'Accept Report',
                        },
                    },
                    failed: 'Failed to handle the report.',
                    reject: {
                        confirmation: {
                            cancel: 'Reject cancelled',
                            message: 'Reject the report of episode {count}?',
                            title: 'Reject Report',
                        },
                    },
                },
                column: {
                    created_at: 'Reported At',
                    handled_at: 'Handled At',
                    released_up_to: 'Released Now',
                    reported_up_to: 'Reported Up To',
                    season_no: 'Season',
                    status: 'Status',
                    title: 'Title',
                },
                menu: {
                    accept: 'Accept',
                    reject: 'Reject',
                    view: 'Open Title',
                },
                metadata_load_failed: 'Failed to load the table settings.',
            },
            shelf_season_details_form: {
                form: {
                    first_release_date: {
                        label: 'First Release',
                    },
                    name: {
                        label: 'Name',
                        placeholder: 'e.g. Season 2, Final Season',
                    },
                    release_note: {
                        label: 'Release Note',
                        placeholder: 'e.g. New episode every Saturday',
                    },
                    release_status: {
                        label: 'Release Status',
                    },
                    released_up_to: {
                        label: 'Released Up To',
                    },
                    season_no: {
                        label: 'Season No.',
                    },
                    unit_count: {
                        label: 'Episodes',
                    },
                },
                rules: {
                    name: {
                        max: 'At most {max} characters.',
                    },
                    release_note: {
                        max: 'At most {max} characters.',
                    },
                    season_no: {
                        required: 'Enter the season number.',
                    },
                },
            },
            shelf_sync_run_table: {
                column: {
                    changed_count: 'Changed',
                    failed_count: 'Failed',
                    finished_at: 'Finished At',
                    message: 'Errors',
                    started_at: 'Started At',
                    status: 'Status',
                    title_count: 'Titles',
                    trigger: 'Trigger',
                },
                metadata_load_failed: 'Failed to load the table settings.',
            },
            shelf_title_details_form: {
                fields: {
                    category: 'Category',
                    country: 'Country',
                    end_date: 'End Date',
                    first_release_date: 'First Release',
                    genres: 'Genres',
                    language: 'Language',
                    length_unit: 'Length Unit',
                    length_value: 'Length',
                    name: 'Name',
                    original_name: 'Original Name',
                    release_status: 'Release Status',
                    summary: 'Summary',
                    total_seasons: 'Seasons',
                    total_units: 'Episodes',
                    type: 'Type',
                    year: 'Year',
                },
                form: {
                    category: {
                        label: 'Category',
                    },
                    country: {
                        label: 'Country',
                    },
                    end_date: {
                        label: 'End Date',
                    },
                    first_release_date: {
                        label: 'First Release',
                    },
                    genres: {
                        label: 'Genres',
                    },
                    language: {
                        label: 'Language',
                    },
                    length_minutes: {
                        label: 'Length per Episode (minutes)',
                    },
                    name: {
                        label: 'Name',
                    },
                    original_name: {
                        label: 'Original Name',
                        placeholder: 'Name in its own language',
                    },
                    release_status: {
                        label: 'Release Status',
                    },
                    summary: {
                        label: 'Summary',
                    },
                    total_units: {
                        label: 'Total Episodes',
                    },
                    type: {
                        label: 'Type',
                    },
                    unlock_fields: {
                        label: 'Fields Locked by Hand',
                        tooltip: 'Fields you edit are locked against syncs. Ticked fields go back to the data sources at the next sync.',
                    },
                    year: {
                        label: 'Year',
                    },
                },
                rules: {
                    category: {
                        required: 'Choose a category.',
                    },
                    name: {
                        max: 'At most {max} characters.',
                        required: 'Enter the name.',
                    },
                    original_name: {
                        max: 'At most {max} characters.',
                    },
                    release_status: {
                        required: 'Choose the release status.',
                    },
                    summary: {
                        max: 'At most {max} characters.',
                    },
                    type: {
                        required: 'Choose a type.',
                    },
                },
            },
            shelf_title_table: {
                action: {
                    delete: {
                        confirmation: {
                            cancel: 'Delete title cancelled',
                            message: "Delete this title? Everyone's records of it are removed too.",
                            title: 'Delete Title',
                        },
                        failed: 'Failed to delete the title.',
                    },
                },
                column: {
                    country: 'Country',
                    name: 'Name',
                    poster: 'Poster',
                    primary_provider: 'Primary Source',
                    release_status: 'Release Status',
                    released: 'Released',
                    type: 'Type',
                    updated_at: 'Updated At',
                    year: 'Year',
                },
                menu: {
                    delete: 'Delete',
                    edit: 'Edit',
                    merge: 'Merge a Duplicate',
                    view: 'Open',
                },
                metadata_load_failed: 'Failed to load the table settings.',
                toolbar: {
                    create: 'Create Title',
                },
            },
            shelf_unit_calendar: {
                undated: 'No release date yet: {range} ({count})',
            },
            shelf_unit_schedule_table: {
                column: {
                    episode: 'Episode',
                    name: 'Title',
                    release_at: 'Release Date',
                    state: 'Status',
                },
                no_date: 'Date unknown',
                state: {
                    out: 'Out',
                    special: 'Special',
                    upcoming: 'Not out yet',
                    watched: 'Watched',
                },
            },
            shelf_unit_table: {
                add: 'Add Episode',
                column: {
                    label: 'Label',
                    length_minutes: 'Minutes',
                    name: 'Name',
                    order: '#',
                    release_at: 'Release Time',
                    unit_no: 'No.',
                    variant: 'Kind',
                },
                remove: 'Remove ({count})',
                rules: {
                    name_max: 'At most {max} characters.',
                    unit_no: 'The number cannot be negative.',
                },
            },
            shelf_value_map_table: {
                column: {
                    dictionary_value: 'Dictionary Value',
                    external_label: 'Source Label',
                    external_value: 'Source Value',
                    hit_count: 'Hits',
                    kind: 'Kind',
                    provider: 'Source',
                    status: 'Status',
                    updated_at: 'Updated At',
                },
                menu: {
                    edit: 'Map',
                },
                metadata_load_failed: 'Failed to load the table settings.',
            },
            unit_grid: {
                legend: {
                    out: 'Out, not watched',
                    position: 'Stopped partway',
                    special: 'Special (not counted)',
                    upcoming: 'Not out yet',
                    watched: 'Watched',
                },
                mark_up_to: 'Watched up to here',
                release_on: 'Out on {date}',
                save_position: 'Save where I stopped',
                unreleased: 'Not out yet',
                watched: 'Watched',
            },
        },
    },
};
