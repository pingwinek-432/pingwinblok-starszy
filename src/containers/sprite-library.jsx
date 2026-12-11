import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {injectIntl, intlShape, defineMessages} from 'react-intl';
import VM from 'scratch-vm';

import spriteLibraryContent from '../lib/libraries/sprites.json';
import randomizeSpritePosition from '../lib/randomize-sprite-position';
import spriteTags from '../lib/libraries/sprite-tags';

import LibraryComponent from '../components/library/library.jsx';

const messages = defineMessages({
    libraryTitle: {
        defaultMessage: 'Choose a Sprite',
        description: 'Heading for the sprite library',
        id: 'gui.spriteLibrary.chooseASprite'
    }
});

class SpriteLibrary extends React.PureComponent {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleItemSelect'
        ]);
    }
    handleItemSelect (item) {
        if (!item) {
            console.error('PingwinBlok: wybrany duszek nie istnieje w bibliotece.');
            window.alert('Nie udało się wybrać duszka. Spróbuj ponownie.');
            return;
        }
        // Keep the original library entry unchanged.
        const sprite = JSON.parse(JSON.stringify(item));
        const sounds = Array.isArray(sprite.sounds) ? sprite.sounds : [];
        const existingTargetIds = this.props.vm.runtime.targets.map(target => target.id);

        // Add the sprite and its costumes first. Some browsers can leave audio
        // decoding pending; waiting for every sound here would prevent the
        // sprite itself from appearing in the editor.
        sprite.sounds = [];
        randomizeSpritePosition(sprite);

        return this.props.vm.addSprite(JSON.stringify(sprite)).then(() => {
            const addedTarget = this.props.vm.runtime.targets.find(target =>
                !existingTargetIds.includes(target.id) && target.isSprite()
            );

            if (addedTarget) {
                // Load sounds independently so a slow audio decoder cannot
                // block adding the sprite or closing the library.
                sounds.forEach(sound => {
                    this.props.vm.addSound(Object.assign({}, sound, {
                        md5: sound.md5ext
                    }), addedTarget.id).catch(error => {
                            console.warn(
                                'PingwinBlok: nie udało się załadować dźwięku „' +
                                sound.name + '”:',
                                error
                            );
                        });
                });
            }

            this.props.onActivateBlocksTab();
        }).catch(error => {
            console.error('PingwinBlok: nie udało się dodać duszka z biblioteki:', error);
            window.alert(
                'Nie udało się dodać duszka „' + item.name + '”. ' +
                (error && error.message ? error.message : 'Nieznany błąd.')
            );
            throw error;
        });
    }
    render () {
        return (
            <LibraryComponent
                data={spriteLibraryContent}
                id="spriteLibrary"
                tags={spriteTags}
                title={this.props.intl.formatMessage(messages.libraryTitle)}
                onItemSelected={this.handleItemSelect}
                onRequestClose={this.props.onRequestClose}
            />
        );
    }
}

SpriteLibrary.propTypes = {
    intl: intlShape.isRequired,
    onActivateBlocksTab: PropTypes.func.isRequired,
    onRequestClose: PropTypes.func,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default injectIntl(SpriteLibrary);
